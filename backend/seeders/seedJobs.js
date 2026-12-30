const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');

// Clearly labelled fictional sample companies (not real partner organizations)
const SAMPLE_COMPANIES = [
  {
    key: 'cloudnova',
    recruiterName: 'Ananya Verma (Sample Recruiter)',
    recruiterEmail: 'sample.cloudnova@jobtrack.local',
    name: 'CloudNova Systems (Sample)',
    description:
      'Sample cloud engineering organization created for JobTrack testing and demonstration.',
    website: 'https://example.com/cloudnova',
    location: 'Bengaluru, Karnataka',
    industry: 'Cloud & SaaS',
    companySize: '51-200',
    contactEmail: 'careers.cloudnova@example.com',
  },
  {
    key: 'finpulse',
    recruiterName: 'Rohan Deshmukh (Sample Recruiter)',
    recruiterEmail: 'sample.finpulse@jobtrack.local',
    name: 'FinPulse Analytics (Sample)',
    description:
      'Sample fintech and analytics company created for JobTrack testing and demonstration.',
    website: 'https://example.com/finpulse',
    location: 'Mumbai, Maharashtra',
    industry: 'FinTech & Data',
    companySize: '201-500',
    contactEmail: 'careers.finpulse@example.com',
  },
  {
    key: 'bytecraft',
    recruiterName: 'Priya Nair (Sample Recruiter)',
    recruiterEmail: 'sample.bytecraft@jobtrack.local',
    name: 'ByteCraft Labs (Sample)',
    description:
      'Sample product engineering studio created for JobTrack testing and demonstration.',
    website: 'https://example.com/bytecraft',
    location: 'Hyderabad, Telangana',
    industry: 'Software Product',
    companySize: '11-50',
    contactEmail: 'careers.bytecraft@example.com',
  },
  {
    key: 'nexagrid',
    recruiterName: 'Karthik Iyer (Sample Recruiter)',
    recruiterEmail: 'sample.nexagrid@jobtrack.local',
    name: 'NexaGrid Tech (Sample)',
    description:
      'Sample AI and enterprise software company created for JobTrack testing and demonstration.',
    website: 'https://example.com/nexagrid',
    location: 'Pune, Maharashtra',
    industry: 'AI & Enterprise Tech',
    companySize: '51-200',
    contactEmail: 'careers.nexagrid@example.com',
  },
];

const futureDate = (daysAhead) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);

const SAMPLE_JOBS = [
  {
    companyKey: 'cloudnova',
    title: 'MERN Stack Developer',
    description:
      'Build and maintain responsive web applications using MongoDB, Express.js, React, and Node.js. Collaborate with product and QA engineers to ship reliable REST APIs and clean UI components.',
    responsibilities: [
      'Develop reusable React components and integrate REST APIs.',
      'Design Mongoose schemas and optimize MongoDB queries.',
      'Implement input validation, authentication guards, and error handling.',
    ],
    qualifications: [
      'B.E./B.Tech/MCA/BCA or equivalent practical experience.',
      'Solid understanding of JavaScript (ES6+), async/await, and Git.',
    ],
    skills: ['MongoDB', 'Express.js', 'React', 'Node.js', 'Tailwind CSS', 'REST API'],
    experienceRequired: '0-2 years',
    experienceLevel: 'Entry Level',
    salaryMin: 450000,
    salaryMax: 750000,
    salaryRange: '₹4.5L – ₹7.5L / yr',
    employmentType: 'Full-time',
    workMode: 'Hybrid',
    location: 'Bengaluru, Karnataka',
    vacancies: 3,
    deadline: futureDate(30),
    questions: ['Share a GitHub link to your best MERN project.'],
  },
  {
    companyKey: 'nexagrid',
    title: 'Java Developer',
    description:
      'Design and deliver scalable backend microservices using Java and Spring Boot. Work with relational and NoSQL data stores, write unit tests, and participate in code reviews.',
    responsibilities: [
      'Build RESTful backend services using Java 17 and Spring Boot.',
      'Optimize SQL queries and integrate caching where needed.',
      'Write automated unit and integration tests using JUnit.',
    ],
    qualifications: [
      'Strong fundamentals in OOP, collections, and multithreading.',
      'Familiarity with Spring Boot, Maven/Gradle, and Git.',
    ],
    skills: ['Java', 'Spring Boot', 'SQL', 'REST API', 'JUnit', 'Docker'],
    experienceRequired: '1-3 years',
    experienceLevel: 'Mid Level',
    salaryMin: 600000,
    salaryMax: 1000000,
    salaryRange: '₹6L – ₹10L / yr',
    employmentType: 'Full-time',
    workMode: 'On-site',
    location: 'Pune, Maharashtra',
    vacancies: 2,
    deadline: futureDate(35),
  },
  {
    companyKey: 'bytecraft',
    title: 'Python Developer',
    description:
      'Join our backend team to create API services, automation scripts, and data ingestion pipelines using Python, FastAPI, and PostgreSQL.',
    responsibilities: [
      'Build high-performance APIs with FastAPI or Django REST Framework.',
      'Write clean, testable Python code with proper logging and error handling.',
      'Automate recurring workflows and integrate third-party webhooks.',
    ],
    qualifications: [
      'Hands-on experience with Python 3.x and REST API design.',
      'Familiarity with SQL databases and Linux command line.',
    ],
    skills: ['Python', 'FastAPI', 'Django', 'PostgreSQL', 'Docker', 'Git'],
    experienceRequired: '1-2 years',
    experienceLevel: 'Entry Level',
    salaryMin: 500000,
    salaryMax: 850000,
    salaryRange: '₹5L – ₹8.5L / yr',
    employmentType: 'Full-time',
    workMode: 'Hybrid',
    location: 'Hyderabad, Telangana',
    vacancies: 2,
    deadline: futureDate(28),
  },
  {
    companyKey: 'cloudnova',
    title: 'React Developer',
    description:
      'Craft crisp, accessible, and fast single-page applications in React and Vite. Focus on component architecture, state management, and responsive layouts.',
    responsibilities: [
      'Translate Figma designs into clean React + Tailwind CSS interfaces.',
      'Manage server state, forms, loading skeletons, and error boundaries.',
      'Optimize bundle size and Core Web Vitals.',
    ],
    qualifications: [
      'Proficiency in React hooks, React Router, and modern CSS.',
      'Experience integrating Axios/Fetch with RESTful backends.',
    ],
    skills: ['React', 'JavaScript', 'Vite', 'Tailwind CSS', 'React Router', 'Axios'],
    experienceRequired: '0-2 years',
    experienceLevel: 'Entry Level',
    salaryMin: 400000,
    salaryMax: 700000,
    salaryRange: '₹4L – ₹7L / yr',
    employmentType: 'Full-time',
    workMode: 'Remote',
    location: 'Remote – India',
    vacancies: 2,
    deadline: futureDate(25),
  },
  {
    companyKey: 'bytecraft',
    title: 'Frontend Developer',
    description:
      'Work closely with designers and product managers to build interactive dashboards, responsive landing pages, and design-system components.',
    responsibilities: [
      'Build accessible, mobile-first web layouts using HTML5, CSS3, and React.',
      'Write component tests with Vitest and React Testing Library.',
      'Maintain consistent visual design tokens across pages.',
    ],
    qualifications: [
      'Strong grasp of semantic HTML, Flexbox, CSS Grid, and responsive design.',
      'Portfolio demonstrating deployed web interfaces.',
    ],
    skills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Vitest'],
    experienceRequired: '0-1 years',
    experienceLevel: 'Fresher',
    salaryMin: 350000,
    salaryMax: 550000,
    salaryRange: '₹3.5L – ₹5.5L / yr',
    employmentType: 'Full-time',
    workMode: 'Hybrid',
    location: 'Gurugram, Haryana',
    vacancies: 2,
    deadline: futureDate(32),
  },
  {
    companyKey: 'finpulse',
    title: 'Backend Developer',
    description:
      'Architect secure, reliable Node.js and Express APIs supporting financial reporting, audit logs, and role-based access control.',
    responsibilities: [
      'Design modular Express MVC controllers, middleware, and validators.',
      'Secure endpoints with JWT cookies, RBAC, and rate limiting.',
      'Model relational and document schemas with proper indexes.',
    ],
    qualifications: [
      'Experience building production REST APIs with Node.js and Express.',
      'Knowledge of MongoDB or PostgreSQL indexing and security best practices.',
    ],
    skills: ['Node.js', 'Express.js', 'MongoDB', 'JWT', 'Redis', 'REST API'],
    experienceRequired: '2-4 years',
    experienceLevel: 'Mid Level',
    salaryMin: 800000,
    salaryMax: 1300000,
    salaryRange: '₹8L – ₹13L / yr',
    employmentType: 'Full-time',
    workMode: 'On-site',
    location: 'Chennai, Tamil Nadu',
    vacancies: 1,
    deadline: futureDate(40),
  },
  {
    companyKey: 'nexagrid',
    title: 'Software Engineer',
    description:
      'Generalist software engineering role spanning backend services, web interfaces, testing, and cloud deployment pipelines.',
    responsibilities: [
      'Own features end-to-end from technical design to deployment.',
      'Participate in debugging, code reviews, and sprint planning.',
      'Write clear technical documentation for teammates.',
    ],
    qualifications: [
      'Strong data structures, algorithms, and problem-solving skills.',
      'Comfortable with at least one backend language and JavaScript.',
    ],
    skills: ['JavaScript', 'Node.js', 'SQL', 'Data Structures', 'Git', 'CI/CD'],
    experienceRequired: '0-2 years',
    experienceLevel: 'Entry Level',
    salaryMin: 550000,
    salaryMax: 900000,
    salaryRange: '₹5.5L – ₹9L / yr',
    employmentType: 'Full-time',
    workMode: 'Hybrid',
    location: 'Noida, Uttar Pradesh',
    vacancies: 4,
    deadline: futureDate(38),
  },
  {
    companyKey: 'finpulse',
    title: 'Full Stack Developer',
    description:
      'Deliver customer-facing analytics dashboards and high-throughput APIs in a collaborative agile squad using React, Node.js, and MongoDB.',
    responsibilities: [
      'Implement end-to-end product features across UI and API layers.',
      'Build data visualization views using Recharts or Chart.js.',
      'Ensure API performance, validation, and security compliance.',
    ],
    qualifications: [
      '2+ years of full-stack web development experience.',
      'Comfort deploying apps to cloud platforms and debugging logs.',
    ],
    skills: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'Recharts', 'AWS'],
    experienceRequired: '2-5 years',
    experienceLevel: 'Mid Level',
    salaryMin: 900000,
    salaryMax: 1500000,
    salaryRange: '₹9L – ₹15L / yr',
    employmentType: 'Full-time',
    workMode: 'Hybrid',
    location: 'Mumbai, Maharashtra',
    vacancies: 2,
    deadline: futureDate(27),
  },
  {
    companyKey: 'finpulse',
    title: 'Data Analyst',
    description:
      'Analyze transaction trends, build interactive KPI dashboards, and provide actionable insights to product and business teams.',
    responsibilities: [
      'Write complex SQL queries and Python notebooks for exploratory analysis.',
      'Create executive dashboards using Power BI or Tableau.',
      'Collaborate with engineers to validate tracking data quality.',
    ],
    qualifications: [
      'Strong SQL, Excel, and data visualization fundamentals.',
      'Working knowledge of Python (Pandas) and statistics.',
    ],
    skills: ['SQL', 'Python', 'Pandas', 'Power BI', 'Excel', 'Statistics'],
    experienceRequired: '0-2 years',
    experienceLevel: 'Entry Level',
    salaryMin: 450000,
    salaryMax: 750000,
    salaryRange: '₹4.5L – ₹7.5L / yr',
    employmentType: 'Full-time',
    workMode: 'On-site',
    location: 'Bengaluru, Karnataka',
    vacancies: 2,
    deadline: futureDate(33),
  },
  {
    companyKey: 'nexagrid',
    title: 'AI/ML Intern',
    description:
      'Six-month internship focused on applied machine learning, text classification, evaluation pipelines, and integrating ML APIs into web applications.',
    responsibilities: [
      'Clean and preprocess training datasets using Python and Pandas.',
      'Experiment with scikit-learn and transformer-based NLP baselines.',
      'Document model metrics and assist with FastAPI deployment.',
    ],
    qualifications: [
      'Pursuing final-year B.Tech/M.Tech/MCA/M.Sc in CS, AI, or Data Science.',
      'Basic familiarity with Python, NumPy, and Git.',
    ],
    skills: ['Python', 'Machine Learning', 'scikit-learn', 'Pandas', 'NLP', 'Git'],
    experienceRequired: '0-1 years (Internship)',
    experienceLevel: 'Fresher',
    salaryMin: 240000,
    salaryMax: 360000,
    salaryRange: '₹20k – ₹30k / month',
    employmentType: 'Internship',
    workMode: 'Remote',
    location: 'Remote – India',
    vacancies: 3,
    deadline: futureDate(21),
    questions: ['Describe one ML or data project you have built.'],
  },
];

const seedJobs = async () => {
  await connectDB();

  const companyByKey = new Map();
  let companiesCreated = 0;

  for (const cfg of SAMPLE_COMPANIES) {
    let recruiter = await User.findOne({ email: cfg.recruiterEmail });
    if (!recruiter) {
      // Random strong password so sample recruiter accounts have no weak hardcoded password
      const randomPassword = `${crypto.randomBytes(12).toString('base64url')}A1!`;
      recruiter = await User.create({
        name: cfg.recruiterName,
        email: cfg.recruiterEmail,
        password: randomPassword,
        role: 'recruiter',
        accountStatus: 'active',
        location: cfg.location,
        headline: `Talent Partner at ${cfg.name}`,
      });
    }

    let company = await Company.findOne({ recruiterId: recruiter._id });
    if (!company) {
      company = await Company.create({
        recruiterId: recruiter._id,
        name: cfg.name,
        description: cfg.description,
        website: cfg.website,
        location: cfg.location,
        industry: cfg.industry,
        companySize: cfg.companySize,
        contactEmail: cfg.contactEmail,
        approvalStatus: 'approved',
      });
      companiesCreated += 1;
    }

    companyByKey.set(cfg.key, { company, recruiter });
  }

  let jobsCreated = 0;
  let jobsSkipped = 0;

  for (const item of SAMPLE_JOBS) {
    const owner = companyByKey.get(item.companyKey);
    const existing = await Job.findOne({
      companyId: owner.company._id,
      title: item.title,
    });

    if (existing) {
      jobsSkipped += 1;
      continue;
    }

    await Job.create({
      companyId: owner.company._id,
      recruiterId: owner.recruiter._id,
      title: item.title,
      description: item.description,
      responsibilities: item.responsibilities,
      qualifications: item.qualifications,
      skills: item.skills,
      experienceRequired: item.experienceRequired,
      experienceLevel: item.experienceLevel,
      salaryMin: item.salaryMin,
      salaryMax: item.salaryMax,
      salaryRange: item.salaryRange,
      employmentType: item.employmentType,
      workMode: item.workMode,
      location: item.location,
      vacancies: item.vacancies,
      deadline: item.deadline,
      questions: item.questions || [],
      status: 'published',
      approvalStatus: 'approved',
      applicantsCount: 0,
    });
    jobsCreated += 1;
  }

  console.log(
    `Sample seed complete — companies created: ${companiesCreated}, jobs created: ${jobsCreated}, existing jobs skipped: ${jobsSkipped}.`
  );

  await mongoose.disconnect();
  process.exit(0);
};

seedJobs().catch(async (error) => {
  console.error('Job seeding failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
