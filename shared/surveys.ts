import { COURSES_BY_LEVEL_TERM } from './courses.ts'
import type { Answers, Option, Question, Survey } from './types.ts'

/** Change this at the start of each course evaluation round. */
export const COURSE_EVALUATION_SEMESTER = 'Winter 2026'

export const PRIVACY_NOTE = 'Your answers are confidential and used only to improve the program.'

export const SCALES = {
  agreement: ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'],
  relevance: ['Not relevant', '', '', 'Very relevant'],
}

export const PROGRAM_OUTCOMES: Record<string, string> = {
  PO1: 'I can apply mathematics, natural science, computing and engineering knowledge to develop solutions to complex engineering problems.',
  PO2: 'I can identify and analyze a complex engineering problem, use research literature, and reach a well-supported conclusion that considers sustainable development.',
  PO3: 'I can design creative solutions, systems or processes that meet identified needs, considering health and safety, whole-life cost, net zero carbon, resources, culture, society and the environment.',
  PO4: 'I can investigate complex engineering problems using research methods, including designing experiments, analyzing data and drawing valid conclusions.',
  PO5: 'I can create, select and use suitable modern engineering and IT tools, including prediction and modeling, and recognize their limitations.',
  PO6: 'When solving complex engineering problems, I can evaluate the impacts on society, the economy, sustainability, health and safety, legal frameworks and the environment.',
  PO7: 'I can apply ethical principles and relevant national and international laws in engineering practice, and I understand the need for diversity and inclusion.',
  PO8: 'I can work effectively on my own and as a member or leader of a team, including diverse, remote or multidisciplinary teams.',
  PO9: 'I can communicate clearly and inclusively on complex engineering work through reports, design documents and presentations, taking cultural, language and learning differences into account.',
  PO10: 'I can apply engineering management principles and economic decision-making to my own work and to managing projects in multidisciplinary teams.',
  PO11: 'I can learn independently, adapt to new and emerging technologies, and think critically about technological change.',
  PO12: 'I know and understand the competences needed to turn an opportunity or idea into a new business.',
}

const PEOS = {
  1: 'Graduates will progress in their chosen profession and achieve career advancement in their respective fields.',
  2: 'Graduates will demonstrate ethical behavior, teamwork, and leadership in professional environments.',
  3: 'Graduates will identify, develop, and apply relevant and evolving technologies to contribute effectively to professional and entrepreneurial roles.',
  4: 'Graduates will apply their knowledge and skills aligned with relevant Sustainable Development Goals for societal development.',
}

const SDGS = [
  'No Poverty', 'Zero Hunger', 'Good Health and Well-being', 'Quality Education', 'Gender Equality',
  'Clean Water and Sanitation', 'Affordable and Clean Energy', 'Decent Work and Economic Growth',
  'Industry, Innovation and Infrastructure', 'Reduced Inequalities', 'Sustainable Cities and Communities',
  'Responsible Consumption and Production', 'Climate Action', 'Life Below Water', 'Life on Land',
  'Peace, Justice and Strong Institutions', 'Partnerships for the Goals',
]

const SESSIONS = [
  'Summer 2023', 'Winter 2024', 'Summer 2024', 'Winter 2025', 'Summer 2025', 'Winter 2026', 'Summer 2026',
  'Winter 2027', 'Summer 2027', 'Winter 2028', 'Summer 2028', 'Winter 2029', 'Summer 2029',
]

const ORGANIZATION_TYPES = ['Government', 'Private', 'Educational institution', 'Research institution', 'Other']

const FIELDS = [
  'Software Engineering & Application Development (Web, Mobile, Desktop)',
  'Data Science, Machine Learning & AI',
  'Cybersecurity & Information Security',
  'Network Engineering & Cloud Computing (AWS, Azure, DevOps)',
  'Database Administration & Management',
  'Embedded Systems & IoT',
  'Game Development & AR/VR',
  'Quality Assurance (QA) & Software Testing',
  'IT Consultancy & Project Management',
  'Research & Academia (Higher Studies/Teaching)',
  'Fintech & Blockchain Technology',
  'Digital Marketing & UI/UX Design',
  'Entrepreneurship/Business',
  'Other',
]

const NA = 'Not applicable'
const STUDENT_ID_HELP = '16-digit ID starting with 080 (e.g. 0802510102161003) or a 9-digit ID (e.g. 220201013).'

const options = (values: string[]): Option[] => values.map((value) => ({ value, label: value }))

/** Turns [id, statement] pairs into required rating questions. */
const ratings = (rows: [id: string, label: string][], na?: string): Question[] =>
  rows.map(([id, label]) => ({ id, label, type: 'rating', required: true, na }))

const peoRelevance = (): Question[] =>
  Object.entries(PEOS).map(([n, label]) => ({
    id: `peo${n}_relevance`, code: `PEO-${n}`, label, type: 'rating', scale: 'relevance', required: true,
  }))

const studentId: Question = { id: 'student_id', label: 'Student ID', type: 'student_id', required: true, help: STUDENT_ID_HELP }

const coursesIn = (levelTerm: Answers[string]) =>
  COURSES_BY_LEVEL_TERM.find((group) => group.levelTerm === levelTerm)?.courses ?? []

const courseOption = (course: { code: string; title: string }): Option => ({
  value: course.code, label: `${course.code}: ${course.title}`,
})

const ALL_COURSES = [
  ...new Map(COURSES_BY_LEVEL_TERM.flatMap((group) => group.courses).map((c) => [c.code, c])).values(),
]

const courseEvaluation: Survey = {
  slug: 'course-evaluation',
  table: 'course_evaluations',
  number: '01',
  title: `Course Evaluation by Students, ${COURSE_EVALUATION_SEMESTER}`,
  navLabel: 'Course Evaluation',
  audience: 'Students',
  summary: 'Rate one course: its outcomes, the teaching, the assessments and the facilities.',
  intro: 'Complete one form for each course you took.',
  constants: { semester: COURSE_EVALUATION_SEMESTER },
  repeat: { label: 'Evaluate another course', keep: ['student_id', 'level_term'] },
  sections: [
    {
      title: 'Student and course',
      questions: [
        studentId,
        {
          id: 'level_term', label: 'Level-term in which you took this course', type: 'single', required: true,
          options: options(COURSES_BY_LEVEL_TERM.map((group) => group.levelTerm)), resets: ['course', 'achieved_pos'],
        },
        {
          id: 'course', label: 'Course', type: 'dropdown', required: true, resets: ['achieved_pos'],
          emptyText: 'Select your level-term first', options: (a) => coursesIn(a.level_term).map(courseOption),
        },
        { id: 'section_or_teacher', label: 'Section or course teacher', type: 'text', required: true },
        {
          id: 'achieved_pos', label: 'Select your achieved PO/POs (Program Outcome/Program Outcomes) from this course.',
          type: 'multi', help: 'Select all that apply, or leave this empty if none apply.',
          emptyText: 'Select a course to see its Program Outcomes.',
          options: (a) =>
            (coursesIn(a.level_term).find((c) => c.code === a.course)?.pos ?? []).map((po) => ({
              value: po, label: po, detail: PROGRAM_OUTCOMES[po],
            })),
        },
      ],
    },
    {
      title: 'Course outcomes',
      note: 'Rate each one.',
      // The revised form asks for each course's own CO statements. Until the department
      // supplies them, these are the four general statements from the current form.
      questions: ratings([
        ['co1', 'I understand the core concepts, theories, and terminology taught in this course.'],
        ['co2', 'I can apply the knowledge and practical skills gained in this course to solve problems and complete relevant tasks using appropriate tools, software, equipment, or techniques.'],
        ['co3', 'I can analyze a problem and choose a suitable approach to solve it (e.g., calculation, simulation, experiment, design, or data analysis) based on what I learned in this course.'],
        ['co4', 'Overall, I feel I have achieved the learning outcomes expected for this course.'],
      ]),
    },
    {
      title: 'Teaching and learning',
      note: 'Rate each one, or choose “Not applicable”.',
      questions: ratings([
        ['outcomes_explained', 'The course outcomes were explained at the start of the semester.'],
        ['teaching_methods', 'The teaching methods helped me understand the course topics.'],
        ['assessments_matched', 'The assessments matched what was taught.'],
        ['assessments_showed_learning', 'The assessments let me show what I had learned.'],
        ['regular_feedback', 'The course teacher gave me regular feedback on my academic performance.'],
        ['help_available', 'I could get help when I had difficulty in this course.'],
        ['workload_manageable', 'The workload of this course was manageable.'],
        ['facilities_supported', 'The classroom, laboratory and software facilities supported my learning.'],
      ], NA),
    },
    {
      title: 'Other',
      questions: [
        {
          id: 'attendance', label: 'Approximate attendance', type: 'single', required: true,
          options: options(['Below 45%', '45–75%', '75–100%']),
        },
        { id: 'improvement', label: 'How can this course be improved?', type: 'textarea' },
      ],
    },
  ],
}

const poAttainment: Survey = {
  slug: 'po-attainment',
  table: 'po_attainment_responses',
  number: '02',
  title: 'PO Attainment by Final-Semester Students',
  navLabel: 'PO Attainment',
  audience: 'Final-semester students',
  summary: 'Rate how far you achieved each of the twelve Program Outcomes over the whole degree.',
  intro: 'Think about your learning throughout the degree program when you answer.',
  sections: [
    {
      title: 'Student details',
      questions: [
        studentId,
        { id: 'student_name', label: 'Student name', type: 'text', required: true, autoComplete: 'name' },
        {
          id: 'batch', label: 'Batch', type: 'dropdown', required: true,
          options: options(['10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20']),
        },
        { id: 'passing_session', label: 'Passing session', type: 'dropdown', required: true, options: options(SESSIONS) },
        { id: 'email', label: 'Personal e-mail', type: 'email', required: true },
        { id: 'phone', label: 'Phone number', type: 'tel', required: true },
        { id: 'contact_consent', label: 'May we contact you after graduation for the alumni survey?', type: 'yesno', required: true },
      ],
    },
    {
      title: 'Program outcomes',
      note: 'Rate each one. A complex engineering problem has no obvious solution and needs in-depth engineering knowledge.',
      questions: Object.entries(PROGRAM_OUTCOMES).map(([code, label]) => ({
        id: code.toLowerCase(), code, label, type: 'rating', required: true,
      })),
    },
    {
      title: 'About the program',
      note: 'Rate each one, or choose “Not applicable”.',
      questions: [
        ...ratings([
          ['advisor_guidance', 'My advisor guided me on academic and professional matters.'],
          ['industrial_experience', 'The program gave me useful industrial experience, such as an internship, industry visit or an industry project.'],
          ['facilities', 'The library, laboratories and computing facilities met my needs.'],
        ], NA),
        { id: 'comments', label: 'Comments: What should the program improve, and why?', type: 'textarea' },
      ],
    },
  ],
}

const CANNOT_JUDGE = 'Cannot judge'

const employerFeedback: Survey = {
  slug: 'employer-feedback',
  table: 'employer_feedback',
  number: '03',
  title: 'Employer Feedback',
  navLabel: 'Employer',
  audience: 'Employers and supervisors',
  summary: 'Rate a BAUST CSE graduate you supervise, and tell us what the program should strengthen.',
  intro: 'Please complete one form for each BAUST CSE graduate you supervise.',
  repeat: {
    label: 'Rate another graduate',
    keep: ['employer_name', 'designation', 'email', 'organization_name', 'organization_type', 'contact_number', 'address'],
  },
  sections: [
    {
      title: 'Employer',
      questions: [
        { id: 'employer_name', label: 'Name', type: 'text', required: true, autoComplete: 'name' },
        { id: 'designation', label: 'Designation', type: 'text', required: true, autoComplete: 'organization-title' },
        { id: 'email', label: 'E-mail', type: 'email', required: true },
        { id: 'organization_name', label: 'Organization name', type: 'text', required: true, autoComplete: 'organization' },
        { id: 'organization_type', label: 'Organization type', type: 'single', required: true, options: options(ORGANIZATION_TYPES) },
        { id: 'contact_number', label: 'Contact number', type: 'tel' },
        { id: 'address', label: 'Organization address', type: 'text' },
      ],
    },
    {
      title: 'Graduate being rated',
      questions: [
        { id: 'graduate_batch_or_year', label: 'Batch or graduation year', type: 'text', required: true },
        { id: 'graduate_job_role', label: 'Job role', type: 'text', required: true },
        {
          id: 'supervision_length', label: 'Length of supervision', type: 'single', required: true,
          options: options(['Less than 1 year', '1 to 3 years', 'More than 3 years']),
        },
        { id: 'graduate_name', label: 'Graduate’s name', type: 'text' },
      ],
    },
    {
      title: 'PEO-1: Career progress',
      note: 'Rate each statement, or choose “Cannot judge”.',
      questions: ratings([
        ['peo1_keeps_learning', 'The graduate keeps learning and developing professionally.'],
        ['peo1_responsibility', 'The graduate has taken on greater responsibility over time.'],
      ], CANNOT_JUDGE),
    },
    {
      title: 'PEO-2: Ethics, teamwork and leadership',
      note: 'Rate each statement, or choose “Cannot judge”.',
      questions: ratings([
        ['peo2_communication', 'The graduate communicates technical ideas clearly in speech and writing.'],
        ['peo2_teamwork', 'The graduate works well in multidisciplinary teams.'],
        ['peo2_dependable', 'The graduate is dependable.'],
        ['peo2_ethics', 'The graduate behaves ethically at work.'],
        ['peo2_leadership', 'The graduate shows leadership when leading people or tasks.'],
        ['peo2_standards', 'The graduate follows relevant standards, data security rules and regulations.'],
      ], CANNOT_JUDGE),
    },
    {
      title: 'PEO-3: Applying technology',
      note: 'Rate each statement, or choose “Cannot judge”.',
      questions: ratings([
        ['peo3_applies_knowledge', 'The graduate applies computer science and engineering knowledge effectively at work.'],
        ['peo3_adapts', 'The graduate adapts quickly to new technologies and tools.'],
        ['peo3_problem_solving', 'The graduate analyzes problems well and proposes practical solutions.'],
        ['peo3_new_ideas', 'The graduate brings new ideas that improve products, services or processes.'],
      ], CANNOT_JUDGE),
    },
    {
      title: 'PEO-4: Sustainability and society',
      note: 'Rate each statement, or choose “Cannot judge”.',
      questions: ratings([
        ['peo4_resources', 'The graduate uses resources efficiently.'],
        ['peo4_effects', 'The graduate considers the effect of their work on users, society and the environment.'],
      ], CANNOT_JUDGE),
    },
    {
      title: 'Your advice to the program',
      note: 'How relevant is each Program Educational Objective (PEO) to your organization’s needs? 1 = Not relevant, 4 = Very relevant.',
      questions: [
        ...peoRelevance(),
        { id: 'skills_to_strengthen', label: 'Which skills or topics should the program add or strengthen?', type: 'textarea', required: true },
        {
          id: 'would_hire_again', label: 'Would you hire another graduate of this program?', type: 'single', required: true,
          options: options(['Yes', 'No', 'Not sure']),
        },
        { id: 'comments', label: 'Other comments', type: 'textarea' },
      ],
    },
  ],
}

const isWorkingOrStudying = (a: Answers) =>
  Array.isArray(a.current_status) &&
  a.current_status.some((s) => ['Employed', 'Higher study', 'Entrepreneur', 'Freelancing'].includes(s))

const agreesWithSdg = (a: Answers) => typeof a.peo4_sdg_contribution === 'number' && a.peo4_sdg_contribution >= 3

const alumniSurvey: Survey = {
  slug: 'alumni-survey',
  table: 'alumni_responses',
  number: '04',
  title: 'Alumni Survey',
  navLabel: 'Alumni',
  audience: 'Graduates',
  summary: 'Tell us how your career has gone since graduating and how well the program prepared you.',
  intro: 'Tell us about your career since graduating and how well the program prepared you for it.',
  sections: [
    {
      title: 'Personal details',
      questions: [
        { id: 'student_name', label: 'Name', type: 'text', required: true, autoComplete: 'name' },
        { ...studentId, label: 'Student ID at BAUST' },
        { id: 'batch', label: 'Batch', type: 'text', required: true },
        { id: 'graduation_year', label: 'Graduation year', type: 'year', required: true },
        { id: 'email', label: 'E-mail', type: 'email', required: true },
        { id: 'contact_number', label: 'Contact number', type: 'tel', required: true },
        {
          id: 'current_status', label: 'Current status', type: 'multi', required: true, help: 'Choose all that apply.',
          options: options(['Employed', 'Higher study', 'Entrepreneur', 'Freelancing', 'Seeking employment', 'Other']),
        },
        { id: 'designation', label: 'Designation', type: 'text', showIf: isWorkingOrStudying, autoComplete: 'organization-title' },
        { id: 'organization', label: 'Organization', type: 'text', showIf: isWorkingOrStudying, autoComplete: 'organization' },
        {
          id: 'organization_type', label: 'Organization type', type: 'single', required: true,
          options: options(ORGANIZATION_TYPES), showIf: isWorkingOrStudying,
        },
        { id: 'field', label: 'Field', type: 'dropdown', required: true, options: options(FIELDS), showIf: isWorkingOrStudying },
      ],
    },
    {
      title: 'PEO-1: Career progress since graduating',
      note: `${PEOS[1]} Rate each statement, or choose “Not applicable”.`,
      questions: [
        ...ratings([
          ['peo1_seniority', 'I have moved to a more senior role or taken on greater responsibility.'],
          ['peo1_career_fit', 'My current work or study fits my career goals.'],
          ['peo1_adapted', 'I have adapted to new technologies and tools in my field.'],
        ], NA),
        { id: 'peo1_further_study', label: 'I have completed further study, a certification or professional training.', type: 'yesno', required: true },
        {
          id: 'peo1_further_study_details', label: 'Details of the study, certification or training', type: 'text', required: true,
          showIf: (a) => a.peo1_further_study === true,
        },
      ],
    },
    {
      title: 'PEO-2: Ethics, teamwork and leadership',
      note: `${PEOS[2]} Rate each statement, or choose “Not applicable”.`,
      questions: ratings([
        ['peo2_led', 'I have led a team, project or major task.'],
        ['peo2_works_across', 'I work effectively with people from other disciplines and backgrounds.'],
        ['peo2_ethics', 'I have applied professional ethics when making decisions in my work.'],
      ], NA),
    },
    {
      title: 'PEO-3: Applying technology',
      note: `${PEOS[3]} Rate each statement, or choose “Not applicable”.`,
      questions: [
        ...ratings([
          ['peo3_applied_knowledge', 'I have applied my engineering or computing knowledge to real-world challenges in my career.'],
          ['peo3_evolving_tech', 'I have identified and applied evolving technologies in my work.'],
        ], NA),
        { id: 'peo3_started_business', label: 'I have started, or helped to start, a business, product or service.', type: 'yesno', required: true },
        {
          id: 'peo3_started_business_details', label: 'Details of the business, product or service', type: 'text', required: true,
          showIf: (a) => a.peo3_started_business === true,
        },
      ],
    },
    {
      title: 'PEO-4: Contribution to society',
      note: `${PEOS[4]} Rate each statement, or choose “Not applicable”.`,
      questions: [
        ...ratings([
          ['peo4_community', 'I contribute to social or community initiatives through my profession.'],
          ['peo4_sdg_contribution', 'My work has contributed to one or more Sustainable Development Goals.'],
        ], NA),
        {
          id: 'peo4_sdgs', label: 'Which Sustainable Development Goals?', type: 'multi', required: true,
          help: 'Choose all that apply.', showIf: agreesWithSdg,
          options: SDGS.map((name, i) => ({ value: `SDG ${i + 1}`, label: `${i + 1}. ${name}` })),
        },
      ],
    },
    {
      title: 'About the program',
      note: 'Rate each one. These answers are not counted in PEO attainment.',
      questions: ratings([
        ['program_foundation', 'The program gave me a strong foundation in computer science and engineering.'],
        ['program_problem_solving', 'The program gave me strong analytical and problem-solving skills.'],
        ['program_teamwork', 'The program prepared me to work in teams.'],
        ['program_leadership', 'The program prepared me to take leadership roles.'],
        ['program_ethics', 'The program prepared me to act ethically and to consider safety and sustainability.'],
        ['program_learning', 'The program encouraged me to keep learning.'],
      ]),
    },
    {
      title: 'Your advice to the program',
      note: 'How relevant is each Program Educational Objective (PEO) to your career? 1 = Not relevant, 4 = Very relevant.',
      questions: [
        ...peoRelevance(),
        { id: 'skills_to_strengthen', label: 'Which skills or topics should the program add or strengthen?', type: 'textarea', required: true },
        { id: 'supervisor_consent', label: 'May we contact your supervisor for the employer survey?', type: 'yesno', required: true },
        { id: 'supervisor_name', label: 'Supervisor’s name', type: 'text', required: true, showIf: (a) => a.supervisor_consent === true },
        { id: 'supervisor_email', label: 'Supervisor’s e-mail', type: 'email', required: true, showIf: (a) => a.supervisor_consent === true },
        { id: 'comments', label: 'Other comments', type: 'textarea' },
      ],
    },
  ],
}

const facultyFeedback: Survey = {
  slug: 'faculty-feedback',
  table: 'faculty_feedback',
  number: '05',
  title: 'Faculty Feedback',
  navLabel: 'Faculty',
  audience: 'Course teachers',
  summary: 'Review a course you taught: its outcomes, content, assessments and resources.',
  intro: 'Completed by the course teacher at the end of each semester, once per course.',
  repeat: { label: 'Review another course', keep: ['faculty_name', 'semester'] },
  sections: [
    {
      title: 'Details',
      questions: [
        { id: 'faculty_name', label: 'Name', type: 'text', required: true, autoComplete: 'name' },
        { id: 'course', label: 'Course', type: 'dropdown', required: true, options: ALL_COURSES.map(courseOption) },
        { id: 'section', label: 'Section', type: 'text', required: true },
        { id: 'semester', label: 'Semester', type: 'dropdown', required: true, options: options(SESSIONS) },
      ],
    },
    {
      title: 'Course review',
      note: 'Rate each statement, or choose “Not applicable”.',
      questions: ratings([
        ['cos_achievable', 'The COs were achievable within the semester.'],
        ['co_po_mapping', 'The CO-PO mapping of this course is appropriate.'],
        ['content_current', 'The course content is up to date.'],
        ['content_amount', 'The amount of content suits the credit hours.'],
        ['prior_knowledge', 'Students had the knowledge they needed from earlier courses.'],
        ['assessments_measured', 'The assessments measured each CO well.'],
        ['resources_adequate', 'Laboratories, software and other resources were adequate.'],
      ], NA),
    },
    {
      title: 'Written answers',
      questions: [
        { id: 'weakest_co', label: 'Which CO was weakest, and what was the likely cause?', type: 'textarea', required: true },
        { id: 'next_offering', label: 'What will you change in the next offering?', type: 'textarea', required: true },
        { id: 'curriculum_changes', label: 'What changes do you suggest to the curriculum or the POs, and why?', type: 'textarea' },
      ],
    },
  ],
}

export const SURVEYS: Survey[] = [courseEvaluation, poAttainment, employerFeedback, alumniSurvey, facultyFeedback]
