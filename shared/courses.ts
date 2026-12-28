// Courses offered in each level-term, with the Program Outcomes mapped to each.
export type Course = { code: string; title: string; pos: string[] }

export const COURSES_BY_LEVEL_TERM: { levelTerm: string; courses: Course[] }[] = [
  {
    levelTerm: "1 - I",
    courses: [
      { code: "CSE 1100", title: "Introduction to Computer System Sessional", pos: ["PO2", "PO3"] },
      { code: "CSE 1101", title: "Structured Programming Language", pos: ["PO1", "PO2", "PO5", "PO11"] },
      { code: "CSE 1102", title: "Structured Programming Language Sessional", pos: ["PO1", "PO2", "PO5"] },
    ],
  },
  {
    levelTerm: "1 - II",
    courses: [
      { code: "CSE 1201", title: "Discrete Mathematics", pos: ["PO1", "PO2"] },
      { code: "CSE 1203", title: "Object Oriented Programming Language I", pos: ["PO1", "PO3", "PO5"] },
      { code: "CSE 1204", title: "Object Oriented Programming Language I Sessional", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 1208", title: "Numerical Methods Sessional", pos: ["PO1", "PO2", "PO5"] },
    ],
  },
  {
    levelTerm: "2 - I",
    courses: [
      { code: "CSE 2100", title: "Software Development Project I", pos: ["PO2", "PO3", "PO5", "PO9"] },
      { code: "CSE 2101", title: "Digital Logic Design", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 2102", title: "Digital Logic Design Sessional", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 2103", title: "Data Structures and Algorithm I", pos: ["PO1", "PO2", "PO4"] },
      { code: "CSE 2104", title: "Data Structures and Algorithm I Sessional", pos: ["PO1", "PO2", "PO3", "PO4"] },
      { code: "CSE 2105", title: "Applied Statistics for Computer Science", pos: ["PO1", "PO2", "PO5"] },
      { code: "CSE 2108", title: "Object Oriented Programming Language II Sessional", pos: ["PO1", "PO3", "PO5", "PO9"] },
    ],
  },
  {
    levelTerm: "2 - II",
    courses: [
      { code: "CSE 2201", title: "Data Structures and Algorithm II", pos: ["PO1", "PO2", "PO3", "PO4"] },
      { code: "CSE 2202", title: "Data Structures and Algorithm II Sessional", pos: ["PO1", "PO2", "PO3", "PO5", "PO8", "PO9"] },
      { code: "CSE 2203", title: "Theory of Computation", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 2205", title: "Database Management Systems", pos: ["PO1", "PO2", "PO3", "PO5"] },
      { code: "CSE 2206", title: "Database Management Systems Sessional", pos: ["PO5", "PO8", "PO9"] },
    ],
  },
  {
    levelTerm: "3 - I",
    courses: [
      { code: "CSE 3100", title: "Software Development Project II", pos: ["PO1", "PO3", "PO5", "PO6", "PO8", "PO10"] },
      { code: "CSE 3101", title: "Software Engineering", pos: ["PO1", "PO2", "PO4"] },
      { code: "CSE 3102", title: "Software Engineering Sessional", pos: ["PO7", "PO8"] },
      { code: "CSE 3103", title: "Microprocessors, Microcontrollers and Embedded Systems", pos: ["PO2", "PO3", "PO5"] },
      { code: "CSE 3104", title: "Microprocessors, Microcontrollers and Embedded Systems Sessional", pos: ["PO3", "PO6"] },
      { code: "CSE 3105", title: "Computer Architecture", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 3107", title: "Data Communication", pos: ["PO1", "PO2", "PO4"] },
      { code: "CSE 3109", title: "Compiler", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 3110", title: "Compiler Sessional", pos: ["PO2", "PO3", "PO5"] },
    ],
  },
  {
    levelTerm: "3 - II",
    courses: [
      { code: "CSE 3200", title: "Web Engineering Project", pos: ["PO3", "PO5", "PO10", "PO12"] },
      { code: "CSE 3201", title: "Artificial Intelligence", pos: ["PO1", "PO4", "PO11"] },
      { code: "CSE 3202", title: "Artificial Intelligence Sessional", pos: ["PO1", "PO2", "PO4"] },
      { code: "CSE 3203", title: "Operating System", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 3204", title: "Operating System Sessional", pos: ["PO2", "PO3", "PO4", "PO5"] },
      { code: "CSE 3205", title: "Computer Networks", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 3206", title: "Computer Networks Sessional", pos: ["PO1", "PO3", "PO5"] },
      { code: "CSE 3207", title: "Mathematical Analysis for Computer Science", pos: ["PO1", "PO2", "PO5"] },
      { code: "CSE 3209", title: "Information System Design", pos: ["PO1", "PO2", "PO7"] },
      { code: "CSE 3210", title: "Information System Design Sessional", pos: ["PO2", "PO3", "PO5", "PO9"] },
    ],
  },
  {
    levelTerm: "4 - I",
    courses: [
      { code: "CSE 4101", title: "Computer Security", pos: ["PO1", "PO2", "PO7"] },
      { code: "CSE 4102", title: "Computer Security Sessional", pos: ["PO1", "PO2", "PO3", "PO5"] },
      { code: "CSE 4103", title: "Computer Graphics", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 4104", title: "Computer Graphics Sessional", pos: ["PO1", "PO3", "PO5"] },
      { code: "CSE 4125", title: "Internet of Things (IoT)", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 4139", title: "Machine Learning", pos: ["PO2", "PO4", "PO5", "PO11"] },
      { code: "CSE 4100", title: "Industrial Training", pos: ["PO7", "PO8", "PO9", "PO11", "PO12"] },
      { code: "CSE 4126", title: "Internet of Things Sessional", pos: ["PO1", "PO2", "PO10"] },
      { code: "CSE 4140", title: "Machine Learning Sessional", pos: ["PO1", "PO2", "PO5"] },
      { code: "CSE 4142", title: "Object Oriented Software Engineering Sessional", pos: ["PO2", "PO3", "PO4"] },
      { code: "CSE 4000", title: "Project / Thesis", pos: ["PO1", "PO2", "PO3", "PO4", "PO5", "PO6", "PO7", "PO8", "PO9", "PO10", "PO11", "PO12"] },
    ],
  },
  {
    levelTerm: "4 - II",
    courses: [
      { code: "CSE 4000", title: "Project / Thesis", pos: ["PO1", "PO2", "PO3", "PO4", "PO5", "PO6", "PO7", "PO8", "PO9", "PO10", "PO11", "PO12"] },
      { code: "CSE 4215", title: "Professional Issues and Ethics for Computer Science", pos: ["PO6", "PO7", "PO8"] },
      { code: "CSE 4245", title: "Digital Image Processing", pos: ["PO1", "PO4", "PO5"] },
      { code: "CSE 4249", title: "VLSI Design", pos: ["PO1", "PO2", "PO3"] },
      { code: "CSE 4251", title: "Data Warehousing and Data Mining", pos: ["PO1", "PO2", "PO3", "PO4"] },
      { code: "CSE 4246", title: "Digital Image Processing Sessional", pos: ["PO2", "PO3", "PO4"] },
      { code: "CSE 4250", title: "VLSI Design Sessional", pos: ["PO1", "PO2", "PO4"] },
      { code: "CSE 4252", title: "Data Warehousing and Data Mining Sessional", pos: ["PO2", "PO3", "PO4"] },
    ],
  },
]
