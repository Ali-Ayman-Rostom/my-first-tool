# CLI GPA Calculator - Spec

## 1. Goal
Calculate a student's weighted semester GPA from course grades and credit hours directly in the command line.

## 2. Inputs
Command-line arguments in the format `<grade>:<credits>` (e.g., `A:3 B+:4 C:2`).
Supported grades: A (4.0), A- (3.7), B+ (3.3), B (3.0), B- (2.7), C+ (2.3), C (2.0), C- (1.7), D+ (1.3), D (1.0), F (0.0).

## 3. Outputs
Prints the total credits and the calculated GPA rounded to 2 decimal places (e.g., `Total Credits: 9 | GPA: 3.24`).

## 4. Edge Cases
- No arguments provided: print usage message and exit with error code 1.
- Invalid grade letter or non-positive credit hours: throw an error with a clear message.
- Lowercase grades (e.g., `a:3`): handled case-insensitively.
