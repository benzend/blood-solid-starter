# Blood and Rust, compared

Written by `make bench`. This compares two templates, not two languages:

- **The page's files:** Blood keeps them in memory. The Rust server reads them from disk for each request.
- **The database:** both have 10 connections. Blood runs at most 8 database requests at once.
- **Passwords:** both use Argon2id with the same settings.
- **"Faster"** names a winner only when its slowest round beat the other's fastest.

| Request | At once | Blood per second | Rust per second | Faster | Blood wait, middle / slowest 1% | Rust wait, middle / slowest 1% | Blood CPU each | Rust CPU each |
|---|---|---|---|---|---|---|---|---|
| Unknown API path (no database) | 1 | 24,081 | 28,607 | Rust, 1.2x | 0.04 / 0.08 ms | 0.03 / 0.07 ms | 16.9 µs | 21.9 µs |
| Unknown API path (no database) | 32 | 104,303 | 120,302 | Rust, 1.2x | 0.28 / 0.65 ms | 0.25 / 0.63 ms | 9.1 µs | 44.2 µs |
| The page's script, 29 KB | 32 | 71,732 | 16,167 | Blood, 4.4x | 0.42 / 0.93 ms | 1.30 / 9.54 ms | 13.5 µs | 376 µs |
| List 10 todos | 1 | 4,858 | 5,852 | Rust, 1.2x | 0.20 / 0.33 ms | 0.16 / 0.28 ms | 139 µs | 101 µs |
| List 10 todos | 32 | 18,005 | 20,197 | Rust, 1.1x | 1.74 / 2.56 ms | 1.52 / 2.19 ms | 298 µs | 159 µs |
| Add a todo | 32 | 17,595 | 18,008 | Too close to call | 1.75 / 3.27 ms | 1.65 / 3.54 ms | 225 µs | 156 µs |
| Sign up (hashes a password) | 8 | 516 | 475 | Too close to call | 15.33 / 23.09 ms | 16.41 / 25.36 ms | 13,916 µs | 15,386 µs |

| | Blood | Rust |
|---|---|---|
| Memory at rest | 6 MB | 6 MB |
| Memory after the test | 159 MB | 169 MB |
| Program size | 2.7 MB | 6.0 MB |

No request failed.

2026-12-23, Apple M4 Pro, Darwin, 12 cores, load 35 at the end. Middle of 5 rounds of 1.5 seconds. Blood server ff698c3, Rust server 65efcfd.
