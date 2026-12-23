# Security and privacy

This is a public open-source library. Report defects directly to the owner through a private channel. If private vulnerability reporting is unavailable, request a private contact channel from the maintainer without disclosing sensitive details publicly. Never include credentials, real employee data or production identifiers in reports.

The toolkit performs deterministic local computation only. No persistence, logging by the library, telemetry, network requests or credentials are required. Applications embedding it are responsible for authentication, data handling and access control. The API is intended for ordinary JSON-like data, not arbitrary executable JavaScript objects or hostile proxies. Inputs are not a substitute for independently verified travel records.

Security review is limited to automated tests and local static inspection, not a third-party audit. Never treat a below-threshold response as authorization or legal advice.
