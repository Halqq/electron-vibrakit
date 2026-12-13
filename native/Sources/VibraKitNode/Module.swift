import CNodeAPI
import Foundation
import VibraKit

/// What `require` runs. Everything friendly about the package is JavaScript; this only plays what it is handed.
@_cdecl("napi_register_module_v1")
public func register(_ env: napi_env, _ exports: napi_value) -> napi_value {
    let functions: [(String, napi_callback)] = [
        ("isSupported", isSupported), ("prepare", prepare), ("play", play), ("stop", stop), ("presets", presets),
    ]
    for (name, function) in functions {
        var value: napi_value?
        napi_create_function(env, name, name.utf8.count, function, nil, &value)
        napi_set_named_property(env, exports, name, value)
    }
    return exports
}

/// () => boolean
private let isSupported: napi_callback = { env, _ in
    var answer: napi_value?
    napi_get_boolean(env, Haptics.isSupported, &answer)
    return answer
}

/// () => void
private let prepare: napi_callback = { _, _ in
    Haptics.prepare()
    return nil
}

/// () => void
private let stop: napi_callback = { _, _ in
    Haptics.stop()
    return nil
}

/// (ahap: string, intensity: number, every?: number) => number, the seconds the pattern lasts
private let play: napi_callback = { env, info in
    guard let env, let info else { return nil }
    let arguments = Arguments(env, info, count: 3)
    guard let ahap = arguments.string(0), let intensity = arguments.number(1) else {
        napi_throw_type_error(env, nil, "Expected an AHAP string and an intensity")
        return nil
    }
    do {
        let pattern = try HapticPattern(ahap: Data(ahap.utf8))
        Haptics.play(pattern, intensity: intensity, every: arguments.number(2))
        var duration: napi_value?
        napi_create_double(env, pattern.duration, &duration)
        return duration
    } catch {
        napi_throw_type_error(env, nil, "This AHAP cannot be read. \(error.localizedDescription)")
        return nil
    }
}

/// () => Record<string, string>, with each preset as AHAP.
private let presets: napi_callback = { env, _ in
    var object: napi_value?
    napi_create_object(env, &object)
    for (name, pattern) in HapticPattern.feedback + HapticPattern.vibrations {
        guard let data = try? pattern.ahap() else { continue }
        let text = String(decoding: data, as: UTF8.self)
        var value: napi_value?
        napi_create_string_utf8(env, text, text.utf8.count, &value)
        napi_set_named_property(env, object, name, value)
    }
    return object
}

/// The arguments of a call coming from JavaScript.
private struct Arguments {
    private let env: napi_env
    private var values: [napi_value?]

    init(_ env: napi_env, _ info: napi_callback_info, count: Int) {
        self.env = env
        values = Array(repeating: nil, count: count)
        var given = count
        napi_get_cb_info(env, info, &given, &values, nil, nil)
    }

    func number(_ index: Int) -> Double? {
        var number = 0.0
        return napi_get_value_double(env, values[index], &number) == napi_ok ? number : nil
    }

    func string(_ index: Int) -> String? {
        var length = 0
        guard napi_get_value_string_utf8(env, values[index], nil, 0, &length) == napi_ok else { return nil }
        // One more for the zero that Node writes at the end.
        var bytes = [CChar](repeating: 0, count: length + 1)
        guard napi_get_value_string_utf8(env, values[index], &bytes, bytes.count, &length) == napi_ok else { return nil }
        return String(decoding: bytes.prefix(length).map(UInt8.init(bitPattern:)), as: UTF8.self)
    }
}
