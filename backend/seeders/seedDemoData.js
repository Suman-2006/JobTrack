const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');

const daysFromNow = (days, hour = 10) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
};

const generateSafePassword = () =>
  (process.env.SEED_DEMO_PASSWORD || '').trim().length >= 8
    ? process.env.SEED_DEMO_PASSWORD.trim()
    : `${crypto.randomBytes(10).toString('base64url')}A1!`;

const seedDemoData = async () => {
  await connectDB();

  const shouldResetPasswords = process.argv.includes('--reset-passwords');
  const demoPassword = generateSafePassword();
  const credentialsCreated = [];

  const ensureUser = async ({ name, email, role, headline, location, skills = [] }) => {
    let user = await User.findOne({ email }).select('+password');
    if (!user) {
      user = await User.create({
        name,
        email,
        password: demoPassword,
        role,
        accountStatus: 'active',
        headline,
        location,
        skills,
      });
      credentialsCreated.push({ email, role });
    } else if (shouldResetPasswords) {
      user.password = demoPassword;
      await user.save();
      credentialsCreated.push({ email, role, reset: true });
    }
    return user;
  };

  // Load existing approved sample jobs created by `npm run seed:jobs`
  const jobs = await Job.find({ approvalStatus: 'approved', status: 'published' })
    .populate('companyId')
    .sort({ createdAt: 1 });

  if (jobs.length < 4) {
    console.error(
      'Not enough approved sample jobs found. Run `npm run seed:jobs` first, then re-run `npm run seed:demo`.'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  // Optionally set/reset password on the primary sample recruiter so you can log in
  const cloudNovaRecruiter = await User.findOne({
    email: 'sample.cloudnova@jobtrack.local',
  }).select('+password');
  if (cloudNovaRecruiter && shouldResetPasswords) {
    cloudNovaRecruiter.password = demoPassword;
    await cloudNovaRecruiter.save();
    credentialsCreated.push({
      email: cloudNovaRecruiter.email,
      role: 'recruiter',
      reset: true,
    });
  }

  // 1. Sample Job Seekers
  const seeker1 = await ensureUser({
    name: 'Aarav Sharma (Sample)',
    email: 'demo.seeker@jobtrack.local',
    role: 'jobseeker',
    headline: 'MERN Stack Developer & Final-Year CS Student',
    location: 'Bengaluru, Karnataka',
    skills: ['React', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'Git'],
  });

  const seeker2 = await ensureUser({
    name: 'Meera Nair (Sample)',
    email: 'demo.seeker2@jobtrack.local',
    role: 'jobseeker',
    headline: 'Full Stack & Data Enthusiast',
    location: 'Hyderabad, Telangana',
    skills: ['Python', 'SQL', 'React', 'Java', 'Pandas'],
  });

  // 2. Sample Pending Company + Pending Job (hidden from Job Seekers until Admin approves!)
  const pendingRecruiter = await ensureUser({
    name: 'Vikram Menon (Sample Recruiter)',
    email: 'demo.pendingrecruiter@jobtrack.local',
    role: 'recruiter',
    headline: 'Hiring Lead at BrightSpark Labs (Sample)',
    location: 'Kochi, Kerala',
  });

  let pendingCompany = await Company.findOne({ recruiterId: pendingRecruiter._id });
  let pendingCompanyCreated = false;
  if (!pendingCompany) {
    pendingCompany = await Company.create({
      recruiterId: pendingRecruiter._id,
      name: 'BrightSpark Labs (Sample - Pending)',
      description:
        'Pending sample company to test the Admin approval gate. Its jobs remain hidden from Job Seekers until approved.',
      website: 'https://example.com/brightspark',
      location: 'Kochi, Kerala',
      industry: 'Cloud & DevOps',
      companySize: '11-50',
      contactEmail: 'hr.brightspark@example.com',
      approvalStatus: 'pending',
    });
    pendingCompanyCreated = true;
  }

  let pendingJob = await Job.findOne({
    companyId: pendingCompany._id,
    title: 'Cloud DevOps Engineer',
  });
  let pendingJobCreated = false;
  if (!pendingJob) {
    pendingJob = await Job.create({
      companyId: pendingCompany._id,
      recruiterId: pendingRecruiter._id,
      title: 'Cloud DevOps Engineer',
      description:
        'Sample job attached to a pending company. Approve BrightSpark Labs and this job in Admin Dashboard to reveal it on Find Jobs.',
      responsibilities: ['Maintain CI/CD pipelines.', 'Monitor cloud workloads.'],
      qualifications: ['Familiarity with Docker, Linux, and GitHub Actions.'],
      skills: ['Docker', 'Linux', 'AWS', 'CI/CD'],
      experienceRequired: '0-2 years',
      experienceLevel: 'Entry Level',
      salaryMin: 500000,
      salaryMax: 850000,
      salaryRange: '₹5L – ₹8.5L / yr',
      employmentType: 'Full-time',
      workMode: 'Remote',
      location: 'Remote – India',
      vacancies: 2,
      deadline: daysFromNow(30),
      status: 'published',
      approvalStatus: 'pending',
    });
    pendingJobCreated = true;
  }

  const findJobByTitle = (title) =>
    jobs.find((j) => j.title.toLowerCase() === title.toLowerCase()) || jobs[0];

  // 3. Mix of verified (visible to recruiters) and pending (awaiting admin verification) applications
  const appSeeds = [
    {
      applicant: seeker1,
      job: findJobByTitle('MERN Stack Developer'),
      status: 'Interview Scheduled',
      verificationStatus: 'verified',
      coverLetter:
        'Excited to contribute full-stack MERN features with clean architecture and automated tests.',
      recruiterFeedback: 'Great portfolio projects. Moving forward to technical interview.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -7 },
        { status: 'Under Review', note: 'Verified by admin & reviewed by recruiter', offset: -5 },
        { status: 'Shortlisted', note: 'Strong React + Node.js fundamentals', offset: -3 },
        { status: 'Interview Scheduled', note: 'Technical Round 1 scheduled (Online)', offset: -1 },
      ],
    },
    {
      applicant: seeker1,
      job: findJobByTitle('React Developer'),
      status: 'Shortlisted',
      verificationStatus: 'verified',
      coverLetter: 'Built responsive dashboards using React, Vite, and Tailwind CSS.',
      recruiterFeedback: 'Shortlisted for upcoming frontend discussion.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -6 },
        { status: 'Shortlisted', note: 'UI architecture sample impressed the team', offset: -2 },
      ],
    },
    {
      applicant: seeker1,
      job: findJobByTitle('Full Stack Developer'),
      status: 'Applied',
      verificationStatus: 'pending', // Hidden from recruiter until Admin verifies!
      coverLetter: 'Interested in building customer analytics dashboards end-to-end.',
      recruiterFeedback: '',
      history: [
        { status: 'Applied', note: 'Application submitted (pending admin verification)', offset: -1 },
      ],
    },
    {
      applicant: seeker1,
      job: findJobByTitle('Data Analyst'),
      status: 'Rejected',
      verificationStatus: 'verified',
      coverLetter: 'Strong SQL and Python foundation from academic analytics projects.',
      recruiterFeedback: 'Thank you for applying; moving forward with candidates having Power BI experience.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -12 },
        { status: 'Under Review', note: 'Reviewed by hiring team', offset: -9 },
        { status: 'Rejected', note: 'Position filled with closer match', offset: -4 },
      ],
    },
    {
      applicant: seeker2,
      job: findJobByTitle('MERN Stack Developer'),
      status: 'Interview Scheduled',
      verificationStatus: 'verified',
      coverLetter: 'Passionate about scalable REST APIs and clean React interfaces.',
      recruiterFeedback: 'Good problem-solving skills. Scheduling system round.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -8 },
        { status: 'Shortlisted', note: 'Profile matched core MERN stack', offset: -4 },
        { status: 'Interview Scheduled', note: 'In-person technical round scheduled', offset: -1 },
      ],
    },
    {
      applicant: seeker2,
      job: findJobByTitle('AI/ML Intern'),
      status: 'Interview Completed',
      verificationStatus: 'verified',
      coverLetter: 'Hands-on with scikit-learn, Pandas, and FastAPI deployment.',
      recruiterFeedback: 'Solid explanation of NLP evaluation metrics.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -10 },
        { status: 'Shortlisted', note: 'Strong ML coursework', offset: -7 },
        { status: 'Interview Scheduled', note: 'Technical Screening scheduled', offset: -5 },
        { status: 'Interview Completed', note: 'Screening round completed', offset: -2 },
      ],
    },
    {
      applicant: seeker2,
      job: findJobByTitle('Python Developer'),
      status: 'Selected',
      verificationStatus: 'verified',
      coverLetter: 'Experienced building FastAPI microservices and clean SQL models.',
      recruiterFeedback: 'Congratulations! Offer discussion details will follow shortly.',
      history: [
        { status: 'Applied', note: 'Application submitted', offset: -15 },
        { status: 'Shortlisted', note: 'Passed coding assessment', offset: -11 },
        { status: 'Interview Completed', note: 'Final panel positive', offset: -6 },
        { status: 'Selected', note: 'Selected for role', offset: -2 },
      ],
    },
    {
      applicant: seeker2,
      job: findJobByTitle('Backend Developer'),
      status: 'Applied',
      verificationStatus: 'pending', // Hidden from recruiter until Admin verifies!
      coverLetter: 'Focused on secure Express.js APIs and MongoDB indexing.',
      recruiterFeedback: '',
      history: [
        { status: 'Applied', note: 'Application submitted (pending admin verification)', offset: 0 },
      ],
    },
  ];

  let appsCreated = 0;
  let appsSkipped = 0;
  const appByKey = new Map();

  for (const seed of appSeeds) {
    const key = `${seed.applicant._id}_${seed.job._id}`;
    let appDoc = await Application.findOne({
      jobId: seed.job._id,
      applicantId: seed.applicant._id,
    });

    if (appDoc) {
      appsSkipped += 1;
      appByKey.set(key, appDoc);
      continue;
    }

    appDoc = await Application.create({
      jobId: seed.job._id,
      companyId: seed.job.companyId._id || seed.job.companyId,
      recruiterId: seed.job.recruiterId,
      applicantId: seed.applicant._id,
      applicantName: seed.applicant.name,
      applicantEmail: seed.applicant.email,
      applicantPhone: '+91 90000 00000',
      resume: {
        fileName: `${seed.applicant.name.replace(/[^a-zA-Z0-9]+/g, '_')}_Demo.pdf`,
        publicId: `sample/demo_${seed.applicant._id}_${seed.job._id}.pdf`,
        resourceType: 'raw',
        deliveryType: 'authenticated',
        size: 64200,
        uploadedAt: daysFromNow(-10),
      },
      coverLetter: seed.coverLetter,
      status: seed.status,
      verificationStatus: seed.verificationStatus,
      verifiedAt: seed.verificationStatus === 'verified' ? daysFromNow(-3) : null,
      verificationNote:
        seed.verificationStatus === 'verified' ? 'Sample verified record' : '',
      recruiterFeedback: seed.recruiterFeedback,
      statusHistory: seed.history.map((h) => ({
        status: h.status,
        note: h.note,
        timestamp: daysFromNow(h.offset),
      })),
    });
    await Job.findByIdAndUpdate(seed.job._id, { $inc: { applicantsCount: 1 } });
    appsCreated += 1;
    appByKey.set(key, appDoc);
  }

  // 4. Scheduled Interviews (upcoming, rescheduled, offline, completed)
  const interviewSeeds = [
    {
      app: appByKey.get(`${seeker1._id}_${findJobByTitle('MERN Stack Developer')._id}`),
      scheduledAt: daysFromNow(2, 11),
      durationMinutes: 45,
      mode: 'Online',
      locationOrLink: 'https://meet.google.com/sample-jobtrack-round1',
      round: 'Technical Round 1 (MERN)',
      instructions: 'Be ready to walk through one React + Express project and share your screen.',
      message: 'Looking forward to speaking with you!',
      status: 'Scheduled',
      feedback: '',
    },
    {
      app: appByKey.get(`${seeker1._id}_${findJobByTitle('React Developer')._id}`),
      scheduledAt: daysFromNow(4, 15),
      durationMinutes: 45,
      mode: 'Online',
      locationOrLink: 'https://meet.google.com/sample-jobtrack-fe',
      round: 'Frontend Pairing Session',
      instructions: 'We will build a small searchable list component live.',
      message: 'Rescheduled slightly later per panel availability.',
      status: 'Rescheduled',
      feedback: '',
    },
    {
      app: appByKey.get(`${seeker2._id}_${findJobByTitle('MERN Stack Developer')._id}`),
      scheduledAt: daysFromNow(5, 10),
      durationMinutes: 60,
      mode: 'Offline',
      locationOrLink: 'CloudNova Sample Office, MG Road, Bengaluru',
      round: 'In-Person Architecture Round',
      instructions: 'Carry a government ID and printed copy of your resume.',
      message: 'Please arrive 10 minutes early at reception.',
      status: 'Scheduled',
      feedback: '',
    },
    {
      app: appByKey.get(`${seeker2._id}_${findJobByTitle('AI/ML Intern')._id}`),
      scheduledAt: daysFromNow(-3, 14),
      durationMinutes: 45,
      mode: 'Online',
      locationOrLink: 'https://meet.google.com/sample-jobtrack-ml',
      round: 'ML Screening Call',
      instructions: 'Review your evaluation metrics and dataset cleaning steps.',
      message: 'Thanks for attending!',
      status: 'Completed',
      feedback: 'Clear understanding of train/test splits and baseline evaluation.',
    },
  ];

  let interviewsCreated = 0;
  let interviewsSkipped = 0;

  for (const seed of interviewSeeds) {
    if (!seed.app) continue;
    const exists = await Interview.findOne({
      applicationId: seed.app._id,
      round: seed.round,
    });
    if (exists) {
      interviewsSkipped += 1;
      continue;
    }

    await Interview.create({
      applicationId: seed.app._id,
      jobId: seed.app.jobId,
      companyId: seed.app.companyId,
      recruiterId: seed.app.recruiterId,
      applicantId: seed.app.applicantId,
      scheduledAt: seed.scheduledAt,
      durationMinutes: seed.durationMinutes,
      mode: seed.mode,
      locationOrLink: seed.locationOrLink,
      round: seed.round,
      instructions: seed.instructions,
      message: seed.message,
      status: seed.status,
      feedback: seed.feedback,
    });
    interviewsCreated += 1;
  }

  // 5. Idempotent sample notifications
  const existingNotifs = await Notification.countDocuments({
    userId: { $in: [seeker1._id, seeker2._id] },
  });
  let notifsCreated = 0;
  if (existingNotifs === 0) {
    await Notification.insertMany([
      {
        userId: seeker1._id,
        type: 'interview_scheduled',
        title: 'Interview scheduled',
        message:
          'CloudNova Systems (Sample) scheduled Technical Round 1 (MERN) for MERN Stack Developer.',
        link: '/interviews',
        isRead: false,
      },
      {
        userId: seeker1._id,
        type: 'shortlisted',
        title: 'Application Shortlisted',
        message: 'Your application for React Developer has been shortlisted.',
        link: '/my-applications',
        isRead: false,
      },
      {
        userId: seeker2._id,
        type: 'selected',
        title: 'Application Selected',
        message: 'Congratulations! You were selected for Python Developer.',
        link: '/my-applications',
        isRead: false,
      },
    ]);
    notifsCreated = 3;
  }

  console.log('Demo data seed complete:');
  console.log(`- Pending company created: ${pendingCompanyCreated ? 1 : 0}`);
  console.log(`- Pending job created: ${pendingJobCreated ? 1 : 0}`);
  console.log(`- Applications created: ${appsCreated} (skipped: ${appsSkipped})`);
  console.log(`- Interviews created: ${interviewsCreated} (skipped: ${interviewsSkipped})`);
  console.log(`- Notifications created: ${notifsCreated}`);

  if (credentialsCreated.length > 0) {
    console.log('\nDemo accounts initialized (password only shown once in terminal):');
    credentialsCreated.forEach((c) => {
      console.log(`  - ${c.role}: ${c.email}`);
    });
    console.log(
      process.env.SEED_DEMO_PASSWORD
        ? '  Password: <set from SEED_DEMO_PASSWORD>'
        : `  Generated dev password: ${demoPassword}`
    );
  }

  await mongoose.disconnect();
  process.exit(0);
};

seedDemoData().catch(async (error) => {
  console.error('Demo seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
