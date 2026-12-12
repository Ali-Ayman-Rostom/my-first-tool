const GRADE_POINTS = {
  'A': 4.0, 'A-': 3.7,
  'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0, 'C-': 1.7,
  'D+': 1.3, 'D': 1.0,
  'F': 0.0,
};

function calculateGPA(entries) {
  if (!entries || entries.length === 0) {
    throw new Error('Provide at least one course in the format GRADE:CREDITS (e.g., A:3 B+:4)');
  }

  let totalPoints = 0;
  let totalCredits = 0;

  for (const entry of entries) {
    const [rawGrade, rawCredits] = entry.split(':');
    const grade = rawGrade ? rawGrade.trim().toUpperCase() : '';
    const credits = Number(rawCredits);

    if (!(grade in GRADE_POINTS)) {
      throw new Error(`Invalid grade: "${rawGrade}"`);
    }
    if (!Number.isFinite(credits) || credits <= 0) {
      throw new Error(`Invalid credits for "${entry}". Must be a positive number.`);
    }

    totalPoints += GRADE_POINTS[grade] * credits;
    totalCredits += credits;
  }

  const gpa = Number((totalPoints / totalCredits).toFixed(2));
  return { totalCredits, gpa };
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const { totalCredits, gpa } = calculateGPA(args);
    console.log(`Total Credits: ${totalCredits} | GPA: ${gpa.toFixed(2)}`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

module.exports = { calculateGPA, GRADE_POINTS };
