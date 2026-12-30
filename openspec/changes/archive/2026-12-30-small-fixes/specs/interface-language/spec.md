# Spec Delta

## ADDED Requirements

### Requirement: Removed texts leave the records
When a contributor writes the English files again, a text the English no longer has SHALL leave, in every
language, the record of what a person has read and the record of the checks, and the command SHALL name
it with its language and record. Every other entry, and the count of the first check, SHALL stay as they
were. Comparing the files without writing them SHALL change no record.

#### Scenario: A text is removed
- **WHEN** a text a person had read in Italian is taken out of the English and of every language, and the English files are written again
- **THEN** its entry is gone from the Italian record and every other entry is as it was, the command names the text, the language and the record, and the tests pass with no other command

#### Scenario: A checked text is removed
- **WHEN** the removed text had been checked by two reviewers in a language
- **THEN** its entry is gone from that language's record of the checks, and the count of the first check is the one recorded then

#### Scenario: Nothing was removed
- **WHEN** the English files are written again and every recorded text is still in the English
- **THEN** no record is written, and none is named

#### Scenario: The English of an area cannot be found
- **WHEN** the English files are written again and the file with the English of an area is missing, or a record cannot be read
- **THEN** the command fails, says which file or what is wrong, and no record and no English file is written

#### Scenario: Only comparing
- **WHEN** a contributor compares the English files without writing them, after a text was removed
- **THEN** the records stay as they were
