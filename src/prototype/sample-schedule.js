const exams = {
  "2026-12-24": [
    { subject: "English 219", time: "8:30 AM – 10:30 AM" },
    { subject: "ITCS 222", time: "11:30 AM – 1:30 PM" },
  ],
  "2026-12-26": [{ subject: "Accounting 112", time: "11:30 AM – 1:30 PM" }],
  "2026-12-31": [{ subject: "Chinese 101", time: "11:30 AM – 1:30 PM" }],
  "2027-01-02": [{ subject: "Math 211", time: "11:30 AM – 1:30 PM" }],
};
const sampleProgress = {
  completed: [
    "2026-12-18:study:0",
    "2026-12-19:study:0",
    "2026-12-20:study:0",
    "2026-12-20:study:1",
    "2026-12-21:study:0",
    "2026-12-19:study:1",
  ],
  placements: [
    { id: "2026-12-19:study:1", date: "2026-12-22", index: 0 },
    { id: "2026-12-21:study:1", date: "2026-12-22", index: 1 },
    { id: "2026-12-22:study:0", date: "2026-12-24", index: 2 },
    { id: "2026-12-22:study:1", date: "2026-12-26", index: 2 },
  ],
};
const study = {
  "2026-12-18": [
    { subject: "ITCS 222", task: "Chapter 11 revision · Part 1 of 2" },
  ],
  "2026-12-19": [
    { subject: "ITCS 222", task: "Chapter 11 revision · Part 2 of 2" },
    { subject: "English 219", task: "Final revision" },
  ],
  "2026-12-20": [
    { subject: "Accounting 112", task: "Revise Chapter 5" },
    { subject: "Math 211", task: "Study Chapter 4.4" },
  ],
  "2026-12-21": [
    { subject: "Accounting 112", task: "Revise Chapter 6" },
    { subject: "Math 211", task: "Study Chapter 4.5" },
  ],
  "2026-12-22": [
    { subject: "Accounting 112", task: "Revise Chapter 8" },
    { subject: "Math 211", task: "Study Chapter 4.7" },
  ],
  "2026-12-23": [
    { subject: "English 219 & ITCS 222", task: "Last revision", finalReview: true },
  ],
  "2026-12-24": [
    { subject: "Accounting 112", task: "Revise Chapter 9", afterExam: true },
  ],
  "2026-12-25": [
    { subject: "Accounting 112", task: "Last revision · Part 1 of 2 (evening)", finalReview: true },
  ],
  "2026-12-26": [
    { subject: "Accounting 112", task: "Last revision · Part 2 of 2 (morning)", finalReview: true },
    { subject: "Math 211", task: "Study Chapter 4.8", afterExam: true },
  ],
  "2026-12-27": [
    { subject: "Math 211", task: "Study Chapter 5.1" },
    { subject: "Math 211", task: "Study Chapter 5.2" },
  ],
  "2026-12-28": [
    { subject: "Math 211", task: "Study Chapter 8.1 · Part 1" },
    { subject: "Math 211", task: "Study Chapter 8.1 · Part 2" },
  ],
  "2026-12-29": [
    { subject: "Math 211", task: "Study Chapter 6.1" },
    { subject: "Math 211", task: "Study Chapter 6.2 · Part 1" },
  ],
  "2026-12-30": [
    { subject: "Chinese 101", task: "Last revision · Part 1 of 2", finalReview: true },
  ],
  "2026-12-31": [
    { subject: "Chinese 101", task: "Last revision · Part 2 of 2", finalReview: true },
    { subject: "Math 211", task: "Study Chapter 6.2 · Part 2", afterExam: true },
  ],
  "2027-01-01": [
    { subject: "Math 211", task: "Last revision · Part 1 of 2", finalReview: true },
  ],
  "2027-01-02": [
    { subject: "Math 211", task: "Last revision · Part 2 of 2", finalReview: true },
  ],
};
