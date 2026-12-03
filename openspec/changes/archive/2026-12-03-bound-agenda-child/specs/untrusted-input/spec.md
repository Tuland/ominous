# Spec Delta

## ADDED Requirements

### Requirement: OmaCal runs within a time and memory bound
Each agenda refresh SHALL run OmaCal with at most 512 MiB of private writable memory and SHALL
stop it after 30 seconds, killing it 5 seconds later if it is still running, so no refresh lasts
past the next 60-second poll when those signals can take effect. When the memory limit cannot be set, OmaCal SHALL NOT run. Every
read stopped this way SHALL be an error in the log and in `status` (`lastError`), and the events
read before SHALL stay in use until a refresh succeeds.

#### Scenario: OmaCal hangs
- **WHEN** OmaCal does not finish within 30 seconds and ends on the stop signal
- **THEN** `status` shows `lastError` "omacal timed out", a meeting from the previous refresh still alerts when it is due, and the next poll starts a new read

#### Scenario: OmaCal ignores the stop signal
- **WHEN** OmaCal is still running 5 seconds after the stop signal, and its output is within 1 MiB
- **THEN** it is killed, `status` shows `lastError` "omacal exited with 9", the events read before stay in use, and the next poll starts a new read

#### Scenario: The memory limit cannot be set
- **WHEN** the agenda read starts with a hard memory limit already below 512 MiB, so the limit cannot be set
- **THEN** OmaCal does not run, the read fails with an error in `lastError`, and the events read before stay in use

#### Scenario: OmaCal needs more memory than the limit
- **WHEN** building the agenda needs more than 512 MiB of private writable memory
- **THEN** OmaCal fails instead of growing further, `status` shows `lastError` "omacal exited with" its exit code, and the events read before stay in use

#### Scenario: A normal agenda
- **WHEN** OmaCal prints a valid agenda well within the time and memory bound
- **THEN** the agenda is read and used as usual, and `lastError` is empty

#### Scenario: An output over the limit and a stopped run
- **WHEN** OmaCal prints more than 1 MiB, whatever its exit code
- **THEN** `status` shows `lastError` "agenda too large", as before this bound
