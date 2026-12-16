//
//  FPError+React.swift
//  RNFingerprint
//
//  Created by Petr Palata on 14.09.2022.
//

import Foundation
import Fingerprint

// The React Native layer collapses every error into a single `FingerprintError` (see
// `sdk/src/errors.ts`). We reject the promise with the API v4 snake_case `code`, the human-readable
// `message`, and — for server errors — the `eventId` carried in the `NSError`'s `userInfo`, which
// React Native forwards to JS as `error.code` / `error.message` / `error.userInfo.eventId`.
extension FPError {
    // The canonical snake_case error code, shared with Android and `@fingerprint/agent`.
    var reactCode: String {
        switch self {
        case .invalidURL:
            return "invalid_url"
        case .invalidURLParams:
            return "invalid_url_params"
        case .apiError(let apiError):
            return apiError.reactCode
        case .networkError:
            return "network_error"
        case .jsonParsingError:
            return "json_parsing_error"
        case .invalidResponseType:
            return "invalid_response_type"
        case .clientTimeout:
            return "client_timeout"
        case .unknownError:
            fallthrough
        @unknown default:
            return "unknown_error"
        }
    }

    // A human-readable message. For API errors we prefer the server-provided message.
    var reactMessage: String {
        switch self {
        case .apiError(let apiError):
            return apiError.message ?? self.description
        case .networkError(let networkError):
            return networkError.localizedDescription
        case .jsonParsingError(let jsonParsingError):
            return jsonParsingError.localizedDescription
        default:
            return self.description
        }
    }

    // The Server API event ID, present only for API errors — populates `FingerprintError.event_id`.
    var reactEventId: String? {
        switch self {
        case .apiError(let apiError):
            return apiError.reactEventId
        default:
            return nil
        }
    }
}

extension APIError {
    // The event ID the Server API attached to the failed request, or `nil` when absent.
    var reactEventId: String? {
        let eventId = self.eventId
        return eventId.isEmpty ? nil : eventId
    }

    // `rawCode` is the snake_case code string sent by the server, including codes
    // unknown to this SDK version (where `code` is nil).
    var reactCode: String {
        return self.errorDetails?.rawCode ?? "unknown_error"
    }

    var message: String? {
        return self.errorDetails?.message
    }
}
