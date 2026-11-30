import { createServer } from 'node:http';

const course = {
  id: 'course-react-fundamentals',
  instructorAddress: 'GABC123...',
  title: 'React Fundamentals for Beginners',
  description:
    'Learn React from the ground up. Build real projects with components, hooks, and state management. Perfect for junior developers transitioning from vanilla JavaScript.',
  category: 'Web Development',
  level: 'Beginner',
  language: 'English',
  thumbnailUrl: null,
  previewVideoUrl: null,
  price: 49.99,
  platformFeePercent: 10,
  status: 'ACTIVE',
  totalLessons: 24,
  totalDuration: 10800,
  totalEnrollments: 342,
  totalRevenue: 17116.58,
  txHash: 'abc123',
  approvedAt: '2025-01-15T00:00:00.000Z',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-15T00:00:00.000Z',
  instructor: {
    name: 'Sarah Chen',
    stellarAddress: 'GABC123...',
    avatarUrl: null,
    bio: 'Senior Frontend Engineer with 8+ years building React applications at scale.',
  },
  modules: [
    {
      id: 'mod-1',
      courseId: 'course-react-fundamentals',
      title: 'Introduction to React',
      position: 1,
      lessons: [
        {
          id: 'lesson-1',
          moduleId: 'mod-1',
          title: 'Welcome & Course Overview',
          description: null,
          type: 'VIDEO',
          videoUrl: null,
          videoDuration: 320,
          content: null,
          resourceUrl: null,
          position: 1,
          isFree: true,
        },
        {
          id: 'lesson-2',
          moduleId: 'mod-1',
          title: 'Setting Up Your Environment',
          description: null,
          type: 'VIDEO',
          videoUrl: null,
          videoDuration: 540,
          content: null,
          resourceUrl: null,
          position: 2,
          isFree: false,
        },
      ],
    },
    {
      id: 'mod-2',
      courseId: 'course-react-fundamentals',
      title: 'Components & Props',
      position: 2,
      lessons: [
        {
          id: 'lesson-3',
          moduleId: 'mod-2',
          title: 'Understanding Components',
          description: null,
          type: 'VIDEO',
          videoUrl: null,
          videoDuration: 720,
          content: null,
          resourceUrl: null,
          position: 1,
          isFree: false,
        },
        {
          id: 'lesson-4',
          moduleId: 'mod-2',
          title: 'Working with Props',
          description: null,
          type: 'TEXT',
          videoUrl: null,
          videoDuration: null,
          content: 'Props are read-only inputs passed to components.',
          resourceUrl: null,
          position: 2,
          isFree: false,
        },
      ],
    },
  ],
  _count: { enrollments: 342 },
  rating: 4.8,
  reviewCount: 127,
  originalPrice: 99.99,
  badge: 'bestseller',
};

const categories = [
  { id: 'cat-1', name: 'Web Development', slug: 'web-development', courseCount: 12 },
  { id: 'cat-2', name: 'Tailoring', slug: 'tailoring', courseCount: 8 },
];

const server = createServer((request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }

  const url = new URL(request.url ?? '/', 'http://127.0.0.1:3102');
  let status = 200;
  let payload;

  if (url.pathname === '/health') {
    payload = { ok: true };
  } else if (url.pathname === '/api/v1/courses/categories') {
    payload = { success: true, data: categories };
  } else if (url.pathname === '/api/v1/courses') {
    payload = {
      success: true,
      data: {
        data: [course],
        meta: { total: 1, limit: 24, page: 1, totalPages: 1 },
      },
    };
  } else if (/^\/api\/v1\/courses\/[^/]+$/.test(url.pathname)) {
    payload = { success: true, data: course };
  } else {
    status = 404;
    payload = { success: false, message: 'No E2E API fixture matches this request.' };
  }

  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(payload));
});

server.listen(3102, '127.0.0.1');
