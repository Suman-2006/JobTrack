process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_jobtrack_v2_tests';
process.env.CLIENT_URL = 'http://localhost:5173';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const app = require('../server');
const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const { generateToken, COOKIE_NAME } = require('../utils/generateToken');
const { hasValidImageSignature, hasValidPdfSignature } = require('../middleware/uploadMiddleware');
const {
  isCloudinaryConfigured,
  uploadPrivateResumeBuffer,
  getSignedResumeUrl,
  isPdfBuffer,
} = require('../config/cloudinary');
const { getApplicationResumeUrl } = require('../controllers/applicationController');
const { getApplicationById, applyForJob, withdrawApplication } = require('../controllers/applicationController');
const { scheduleInterview } = require('../controllers/interviewController');
const { registerUser } = require('../controllers/authController');
const { isSmtpConfigured, sendEmail } = require('../utils/sendEmail');

const restores = [];
const stubMethod = (obj, method, replacement) => {
  const original = obj[method];
  obj[method] = replacement;
  restores.push(() => {
    obj[method] = original;
  });
};

afterEach(() => {
  while (restores.length > 0) restores.pop()();
});

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const makeCookieFor = (user) => {
  stubMethod(User, 'findById', () => ({
    select: async () => user,
  }));
  return `${COOKIE_NAME}=${generateToken(user._id.toString())}`;
};

describe('Upload Magic-Byte Validation', () => {
  it('validates PNG, JPEG, and WebP signatures and rejects fake images', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFFxxxxWEBP');
    const fake = Buffer.from('not-an-image-at-all');
    assert.equal(hasValidImageSignature(png), true);
    assert.equal(hasValidImageSignature(jpg), true);
    assert.equal(hasValidImageSignature(webp), true);
    assert.equal(hasValidImageSignature(fake), false);
  });

  it('validates PDF magic bytes and rejects non-PDF content', () => {
    assert.equal(hasValidPdfSignature(Buffer.from('%PDF-1.7 test')), true);
    assert.equal(hasValidPdfSignature(Buffer.from('<html>not pdf</html>')), false);
  });

  it('rejects resume upload gracefully with 503 when Cloudinary env keys are missing', async () => {
    const prevName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevKey = process.env.CLOUDINARY_API_KEY;
    const prevSecret = process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    try {
      assert.equal(isCloudinaryConfigured(), false);
      await assert.rejects(
        () => Promise.resolve().then(() => uploadPrivateResumeBuffer(Buffer.from('%PDF-1.7'), 'u1', 'cv.pdf')),
        (err) => err.statusCode === 503 && err.message.includes('CLOUDINARY_CLOUD_NAME')
      );
    } finally {
      if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;
      if (prevKey !== undefined) process.env.CLOUDINARY_API_KEY = prevKey;
      if (prevSecret !== undefined) process.env.CLOUDINARY_API_SECRET = prevSecret;
    }
  });

  it('getSignedResumeUrl uses Cloudinary private_download_url API for raw authenticated PDFs', () => {
    const prevName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevKey = process.env.CLOUDINARY_API_KEY;
    const prevSecret = process.env.CLOUDINARY_API_SECRET;
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = '123456';
    process.env.CLOUDINARY_API_SECRET = 'demo-secret';

    try {
      const url = getSignedResumeUrl('jobtrack/resumes/u1/cv_123.pdf', {
        resourceType: 'raw',
        deliveryType: 'authenticated',
        attachment: true,
      });
      assert.ok(url.includes('api.cloudinary.com/v1_1/demo-cloud/raw/download'));
      assert.ok(url.includes('type=authenticated'));
      assert.ok(url.includes('attachment=true'));
      assert.ok(!url.includes('fl_attachment'));
      assert.ok(!url.includes('.pdf.pdf'));
      assert.equal(isPdfBuffer(Buffer.from('%PDF-1.7 body')), true);
      assert.equal(isPdfBuffer(Buffer.from('<html>Error</html>')), false);
    } finally {
      if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;
      else delete process.env.CLOUDINARY_CLOUD_NAME;
      if (prevKey !== undefined) process.env.CLOUDINARY_API_KEY = prevKey;
      else delete process.env.CLOUDINARY_API_KEY;
      if (prevSecret !== undefined) process.env.CLOUDINARY_API_SECRET = prevSecret;
      else delete process.env.CLOUDINARY_API_SECRET;
    }
  });

  it('getApplicationResumeUrl blocks unauthorized users from accessing another user resume (403)', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const recruiterId = new mongoose.Types.ObjectId();
    const intruderId = new mongoose.Types.ObjectId();

    stubMethod(Application, 'findById', async () => ({
      applicantId: ownerId,
      recruiterId,
      resume: { publicId: 'jobtrack/resumes/u1/private.pdf', fileName: 'private.pdf' },
    }));

    const res = createMockRes();
    await getApplicationResumeUrl(
      {
        user: { _id: intruderId, role: 'jobseeker' },
        params: { id: new mongoose.Types.ObjectId().toString() },
        query: { stream: 'true' },
      },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  });
});

describe('Mongoose Models & Privacy Sanitizers', () => {
  it('User model strips password, reset tokens, and private resume publicIds', async () => {
    const user = new User({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
      role: 'jobseeker',
      resumes: [
        {
          fileName: 'alice.pdf',
          publicId: 'jobtrack/resumes/secret_id',
          size: 12345,
          isDefault: true,
        },
      ],
    });
    await user.validate();
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    assert.equal(await user.matchPassword('Password123'), true);
    assert.equal(await user.matchPassword('wrong'), false);

    const json = user.toJSON();
    assert.equal(json.password, undefined);
    assert.equal(json.resumes[0].publicId, undefined);
    assert.equal(json.resumes[0].fileName, 'alice.pdf');
  });

  it('Company, Job, Application, and Interview enforce required schemas and enums', async () => {
    const uid = new mongoose.Types.ObjectId();
    const cid = new mongoose.Types.ObjectId();
    const jid = new mongoose.Types.ObjectId();

    const company = new Company({ recruiterId: uid, name: 'Frigga Cloud' });
    await company.validate();

    const job = new Job({
      companyId: cid,
      recruiterId: uid,
      title: 'MERN Intern',
      description: 'Build scalable APIs and React UIs.',
      location: 'Remote',
      workMode: 'Remote',
      employmentType: 'Internship',
    });
    await job.validate();

    const badJob = new Job({ companyId: cid, recruiterId: uid, title: 'X', description: 'Y', location: 'Z', workMode: 'Mars' });
    await assert.rejects(() => badJob.validate());

    const appDoc = new Application({
      jobId: jid,
      companyId: cid,
      recruiterId: uid,
      applicantId: uid,
      applicantName: 'Alice',
      applicantEmail: 'alice@example.com',
      resume: { fileName: 'cv.pdf', publicId: 'private/cv.pdf' },
      status: 'Shortlisted',
    });
    await appDoc.validate();
    assert.equal(appDoc.toJSON().resume.publicId, undefined);

    const interview = new Interview({
      applicationId: appDoc._id,
      jobId: jid,
      companyId: cid,
      recruiterId: uid,
      applicantId: uid,
      scheduledAt: new Date(),
      mode: 'Online',
      locationOrLink: 'https://meet.google.com/abc',
    });
    await interview.validate();
  });
});

describe('Role-Based Auth, Security & Public Registration Rules', () => {
  it('GET /api/health returns 200 with cloudinaryConfigured flag', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.data.cloudinaryConfigured, 'boolean');
  });

  it('POST /api/auth/register blocks admin role creation (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Admin',
      email: 'admin@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'admin',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('registerUser returns 409 on duplicate email', async () => {
    stubMethod(User, 'findOne', async () => ({ _id: new mongoose.Types.ObjectId() }));
    const res = createMockRes();
    await registerUser(
      { body: { name: 'Dup', email: 'dup@example.com', password: 'Password123', role: 'jobseeker' } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 409);
  });

  it('Protected routes return 401 when unauthenticated', async () => {
    const checks = [
      ['get', '/api/auth/me'],
      ['get', '/api/applications/my-applications'],
      ['get', '/api/recruiter/dashboard'],
      ['get', '/api/admin/dashboard'],
      ['get', '/api/notifications'],
      ['get', '/api/interviews/my-interviews'],
      ['get', '/api/saved-jobs'],
    ];
    for (const [m, url] of checks) {
      const res = await request(app)[m](url);
      assert.equal(res.status, 401, `${m.toUpperCase()} ${url}`);
    }
  });

  it('Job Seeker is forbidden from Admin (403) and Recruiter (403) routes', async () => {
    const seeker = { _id: new mongoose.Types.ObjectId(), role: 'jobseeker', accountStatus: 'active' };
    const cookie = makeCookieFor(seeker);

    const adminRes = await request(app).get('/api/admin/dashboard').set('Cookie', cookie);
    assert.equal(adminRes.status, 403);

    const recRes = await request(app).get('/api/recruiter/dashboard').set('Cookie', cookie);
    assert.equal(recRes.status, 403);
  });

  it('Recruiter is forbidden from Admin routes (403)', async () => {
    const recruiter = { _id: new mongoose.Types.ObjectId(), role: 'recruiter', accountStatus: 'active' };
    const cookie = makeCookieFor(recruiter);
    const res = await request(app).get('/api/admin/companies').set('Cookie', cookie);
    assert.equal(res.status, 403);
  });

  it('Suspended user is blocked with 403 even with a valid JWT', async () => {
    const suspended = { _id: new mongoose.Types.ObjectId(), role: 'jobseeker', accountStatus: 'suspended' };
    const cookie = makeCookieFor(suspended);
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    assert.equal(res.status, 403);
  });

  it('Cookie-authenticated POST without CSRF header or Origin is blocked (403)', async () => {
    const seeker = { _id: new mongoose.Types.ObjectId(), role: 'jobseeker', accountStatus: 'active' };
    const cookie = makeCookieFor(seeker);
    const res = await request(app)
      .post('/api/applications')
      .set('Cookie', cookie)
      .send({ jobId: new mongoose.Types.ObjectId().toString() });
    assert.equal(res.status, 403);
  });
});

describe('Application Ownership, Duplicate Prevention & Withdraw Flow', () => {
  it('applyForJob rejects duplicate applications with 409', async () => {
    const jid = new mongoose.Types.ObjectId();
    const cid = new mongoose.Types.ObjectId();
    stubMethod(Job, 'findOne', () => ({
      populate: async () => ({
        _id: jid,
        title: 'Dev',
        status: 'published',
        approvalStatus: 'approved',
        companyId: { _id: cid, name: 'Acme', approvalStatus: 'approved' },
      }),
    }));
    stubMethod(Application, 'findOne', async () => ({ _id: new mongoose.Types.ObjectId() }));

    const res = createMockRes();
    await applyForJob(
      {
        user: { _id: new mongoose.Types.ObjectId() },
        body: { jobId: jid.toString(), applicantName: 'A', applicantEmail: 'a@b.com' },
      },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 409);
  });

  it('getApplicationById blocks cross-user access with 403', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const recruiterId = new mongoose.Types.ObjectId();
    const intruderId = new mongoose.Types.ObjectId();

    stubMethod(Application, 'findById', () => ({
      populate: function () { return this; },
      select: function () { return this; },
      then: (resolve) =>
        resolve({
          _id: new mongoose.Types.ObjectId(),
          applicantId: { _id: ownerId },
          recruiterId,
          toJSON: () => ({}),
        }),
    }));

    const res = createMockRes();
    await getApplicationById(
      { user: { _id: intruderId, role: 'jobseeker' }, params: { id: new mongoose.Types.ObjectId().toString() } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 403);
  });

  it('withdrawApplication prevents withdrawing already Selected/Rejected applications (400)', async () => {
    stubMethod(Application, 'findOne', () => ({
      populate: async () => ({ status: 'Selected', applicantId: new mongoose.Types.ObjectId() }),
    }));
    const res = createMockRes();
    await withdrawApplication(
      { user: { _id: new mongoose.Types.ObjectId() }, params: { id: new mongoose.Types.ObjectId().toString() }, body: {} },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 400);
  });

  it('recruiter cannot view unverified application details (403) or schedule interview (403)', async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const recruiterId = new mongoose.Types.ObjectId();

    stubMethod(Application, 'findById', () => ({
      populate: function () { return this; },
      select: function () { return this; },
      then: (resolve) =>
        resolve({
          _id: new mongoose.Types.ObjectId(),
          applicantId: { _id: ownerId },
          recruiterId,
          verificationStatus: 'pending',
          toJSON: () => ({}),
        }),
    }));

    const detailRes = createMockRes();
    await getApplicationById(
      { user: { _id: recruiterId, role: 'recruiter' }, params: { id: new mongoose.Types.ObjectId().toString() } },
      detailRes,
      (e) => { throw e; }
    );
    assert.equal(detailRes.statusCode, 403);

    stubMethod(Application, 'findOne', () => ({
      populate: function () { return this; },
      then: (resolve) =>
        resolve({
          _id: new mongoose.Types.ObjectId(),
          recruiterId,
          verificationStatus: 'pending',
          status: 'Applied',
        }),
    }));

    const intRes = createMockRes();
    await scheduleInterview(
      {
        user: { _id: recruiterId, role: 'recruiter' },
        body: {
          applicationId: new mongoose.Types.ObjectId().toString(),
          scheduledAt: new Date().toISOString(),
          mode: 'Online',
          locationOrLink: 'https://meet.google.com/test',
        },
      },
      intRes,
      (e) => { throw e; }
    );
    assert.equal(intRes.statusCode, 403);
  });
});

describe('Forgot Password & Reset Password Security', () => {
  it('User.createPasswordResetToken stores only SHA-256 hash and expires in 15 minutes', () => {
    const crypto = require('crypto');
    const user = new User({ name: 'Reset User', email: 'reset@example.com', password: 'Password123' });
    const before = Date.now();
    const rawToken = user.createPasswordResetToken();
    const expectedHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    assert.equal(user.resetPasswordToken, expectedHash);
    assert.notEqual(user.resetPasswordToken, rawToken);
    const ttlMs = user.resetPasswordExpire.getTime() - before;
    assert.ok(ttlMs > 14 * 60 * 1000 && ttlMs <= 15 * 60 * 1000 + 2000, `Expected ~15m TTL, got ${ttlMs}ms`);
  });

  it('sendEmail and POST /api/auth/forgot-password return 503 when SMTP is not configured', async () => {
    const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];
    const backup = {};
    for (const k of keys) {
      backup[k] = process.env[k];
      delete process.env[k];
    }

    try {
      assert.equal(isSmtpConfigured(), false);
      await assert.rejects(
        () => sendEmail({ to: 'a@b.com', subject: 'Test', text: 'Body' }),
        (err) => err.statusCode === 503 && err.message.includes('SMTP_HOST')
      );

      const res = await request(app).post('/api/auth/forgot-password').send({ email: 'user@example.com' });
      assert.equal(res.status, 503);
      assert.equal(res.body.success, false);
    } finally {
      for (const k of keys) {
        if (backup[k] !== undefined) process.env[k] = backup[k];
        else delete process.env[k];
      }
    }
  });

  it('GET /api/auth/reset-password/:token validates active tokens and rejects expired/invalid ones', async () => {
    stubMethod(User, 'findOne', () => ({ select: async () => null }));
    const badRes = await request(app).get('/api/auth/reset-password/nonexistent-token');
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.success, false);

    stubMethod(User, 'findOne', () => ({ select: async () => ({ _id: new mongoose.Types.ObjectId() }) }));
    const okRes = await request(app).get('/api/auth/reset-password/valid-token');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.valid, true);
  });

  it('POST /api/auth/reset-password updates password, clears token, and rejects reuse', async () => {
    let saved = false;
    const fakeUser = {
      password: 'OldPassword1',
      resetPasswordToken: 'hashed-token',
      resetPasswordExpire: new Date(Date.now() + 10 * 60 * 1000),
      async save() {
        saved = true;
      },
    };

    stubMethod(User, 'findOne', () => ({ select: async () => fakeUser }));
    const res = await request(app).post('/api/auth/reset-password').send({
      token: 'raw-token',
      password: 'NewPassword2',
      confirmPassword: 'NewPassword2',
    });

    assert.equal(res.status, 200);
    assert.equal(saved, true);
    assert.equal(fakeUser.password, 'NewPassword2');
    assert.equal(fakeUser.resetPasswordToken, undefined);
    assert.equal(fakeUser.resetPasswordExpire, undefined);

    // Reused token no longer matches DB query
    stubMethod(User, 'findOne', () => ({ select: async () => null }));
    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      token: 'raw-token',
      password: 'NewPassword3',
      confirmPassword: 'NewPassword3',
    });
    assert.equal(reuseRes.status, 400);
  });
});
