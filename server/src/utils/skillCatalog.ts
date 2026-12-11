import type {
  CollegeRecord,
  IndustryRoleRecord,
  OpportunityRecord,
  ProficiencyLevel,
  SkillCategory,
} from '../types/domain.ts';

export interface CatalogSkill {
  name: string;
  normalizedName: string;
  category: SkillCategory;
  aliases: string[];
  learningTrack: Array<{
    title: string;
    level: ProficiencyLevel;
    estimatedHours: number;
    description: string;
    resourceTitle: string;
    resourceUrl: string;
  }>;
}

export const SKILL_CATALOG: CatalogSkill[] = [
  // Programming Languages
  {
    name: 'C',
    normalizedName: 'c',
    category: 'Programming Languages',
    aliases: ['c programming', 'ansi c'],
    learningTrack: [
      {
        title: 'C Pointers, Memory & Data Structures',
        level: 'Beginner',
        estimatedHours: 14,
        description: 'Master pointers, stack/heap allocation, structs, and core memory models in C.',
        resourceTitle: 'Beej Guide to C Programming',
        resourceUrl: 'https://beej.us/guide/bgc/',
      },
    ],
  },
  {
    name: 'C++',
    normalizedName: 'c++',
    category: 'Programming Languages',
    aliases: ['cpp', 'c plus plus', 'c++17', 'c++20'],
    learningTrack: [
      {
        title: 'Modern C++ & STL Containers',
        level: 'Intermediate',
        estimatedHours: 18,
        description: 'Learn smart pointers, STL algorithms, OOP principles, and competitive problem solving.',
        resourceTitle: 'LearnCpp Structured Guide',
        resourceUrl: 'https://www.learncpp.com/',
      },
    ],
  },
  {
    name: 'Java',
    normalizedName: 'java',
    category: 'Programming Languages',
    aliases: ['core java', 'java 17', 'java 21', 'jdk'],
    learningTrack: [
      {
        title: 'Java OOP, Collections & Concurrency',
        level: 'Intermediate',
        estimatedHours: 20,
        description: 'Build strong foundations in Java classes, streams API, generics, and exception handling.',
        resourceTitle: 'Dev.java Official Tutorials',
        resourceUrl: 'https://dev.java/learn/',
      },
    ],
  },
  {
    name: 'Python',
    normalizedName: 'python',
    category: 'Programming Languages',
    aliases: ['python3', 'py'],
    learningTrack: [
      {
        title: 'Python Core Syntax, Data Structures & Virtual Environments',
        level: 'Beginner',
        estimatedHours: 16,
        description: 'Write idiomatic Python with list comprehensions, decorators, modules, and virtualenvs.',
        resourceTitle: 'Official Python Tutorial',
        resourceUrl: 'https://docs.python.org/3/tutorial/',
      },
    ],
  },
  {
    name: 'JavaScript',
    normalizedName: 'javascript',
    category: 'Programming Languages',
    aliases: ['js', 'es6', 'es2022', 'ecmascript'],
    learningTrack: [
      {
        title: 'JavaScript Fundamentals, Async/Await & DOM',
        level: 'Beginner',
        estimatedHours: 18,
        description: 'Understand closures, event loop, Promises, fetch API, and modern ES6+ syntax.',
        resourceTitle: 'JavaScript.info Modern Tutorial',
        resourceUrl: 'https://javascript.info/',
      },
    ],
  },
  {
    name: 'TypeScript',
    normalizedName: 'typescript',
    category: 'Programming Languages',
    aliases: ['ts'],
    learningTrack: [
      {
        title: 'TypeScript Type System & Generic Interfaces',
        level: 'Intermediate',
        estimatedHours: 12,
        description: 'Add static type safety, discriminated unions, and strict API contracts to JS apps.',
        resourceTitle: 'TypeScript Handbook',
        resourceUrl: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      },
    ],
  },

  // Frontend
  {
    name: 'HTML',
    normalizedName: 'html',
    category: 'Frontend',
    aliases: ['html5', 'semantic html'],
    learningTrack: [
      {
        title: 'Semantic HTML5 & Web Accessibility (ARIA)',
        level: 'Beginner',
        estimatedHours: 6,
        description: 'Structure accessible forms, landmarks, and SEO-friendly document hierarchies.',
        resourceTitle: 'MDN HTML Learning Path',
        resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn/HTML',
      },
    ],
  },
  {
    name: 'CSS',
    normalizedName: 'css',
    category: 'Frontend',
    aliases: ['css3', 'tailwind css', 'tailwindcss', 'scss', 'sass'],
    learningTrack: [
      {
        title: 'Responsive CSS Grid, Flexbox & Utility Design Systems',
        level: 'Beginner',
        estimatedHours: 10,
        description: 'Design responsive layouts with Flexbox, CSS Grid, custom properties, and Tailwind.',
        resourceTitle: 'MDN CSS Layout Guide',
        resourceUrl: 'https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout',
      },
    ],
  },
  {
    name: 'React',
    normalizedName: 'react',
    category: 'Frontend',
    aliases: ['reactjs', 'react.js', 'next.js', 'nextjs'],
    learningTrack: [
      {
        title: 'React Hooks, Component State & Routing',
        level: 'Intermediate',
        estimatedHours: 20,
        description: 'Build modular SPA architectures with hooks, context, form state, and client routing.',
        resourceTitle: 'React Official Learn Guide',
        resourceUrl: 'https://react.dev/learn',
      },
    ],
  },
  {
    name: 'Angular',
    normalizedName: 'angular',
    category: 'Frontend',
    aliases: ['angularjs'],
    learningTrack: [
      {
        title: 'Angular Components, RxJS & Dependency Injection',
        level: 'Intermediate',
        estimatedHours: 22,
        description: 'Develop enterprise single-page applications using TypeScript, signals, and RxJS.',
        resourceTitle: 'Angular Official Tutorials',
        resourceUrl: 'https://angular.dev/tutorials',
      },
    ],
  },
  {
    name: 'Vue',
    normalizedName: 'vue',
    category: 'Frontend',
    aliases: ['vuejs', 'vue.js', 'nuxt'],
    learningTrack: [
      {
        title: 'Vue 3 Composition API & Pinia State',
        level: 'Intermediate',
        estimatedHours: 16,
        description: 'Create reactive interfaces with Vue single-file components and Composition API.',
        resourceTitle: 'Vue.js Official Guide',
        resourceUrl: 'https://vuejs.org/guide/introduction.html',
      },
    ],
  },

  // Backend
  {
    name: 'Node.js',
    normalizedName: 'node.js',
    category: 'Backend',
    aliases: ['nodejs', 'node'],
    learningTrack: [
      {
        title: 'Node.js Event Loop, Streams & Async Architecture',
        level: 'Intermediate',
        estimatedHours: 14,
        description: 'Build non-blocking server applications using Node.js core modules and async patterns.',
        resourceTitle: 'Node.js Official Learn Portal',
        resourceUrl: 'https://nodejs.org/en/learn',
      },
    ],
  },
  {
    name: 'Express.js',
    normalizedName: 'express.js',
    category: 'Backend',
    aliases: ['express', 'expressjs'],
    learningTrack: [
      {
        title: 'Express.js REST APIs, Middleware & JWT Auth',
        level: 'Intermediate',
        estimatedHours: 14,
        description: 'Design structured REST endpoints, validation middleware, error handlers, and auth.',
        resourceTitle: 'Express.js Guide',
        resourceUrl: 'https://expressjs.com/en/guide/routing.html',
      },
    ],
  },
  {
    name: 'Django',
    normalizedName: 'django',
    category: 'Backend',
    aliases: ['django rest framework', 'drf'],
    learningTrack: [
      {
        title: 'Django ORM, Models & REST Framework',
        level: 'Intermediate',
        estimatedHours: 20,
        description: 'Build secure, database-backed Python web APIs with Django and DRF serializers.',
        resourceTitle: 'Django Official Documentation',
        resourceUrl: 'https://docs.djangoproject.com/en/stable/intro/',
      },
    ],
  },
  {
    name: 'Flask',
    normalizedName: 'flask',
    category: 'Backend',
    aliases: ['flask api'],
    learningTrack: [
      {
        title: 'Flask Microservices & Blueprints',
        level: 'Beginner',
        estimatedHours: 10,
        description: 'Serve lightweight Python REST APIs and ML inference endpoints using Flask.',
        resourceTitle: 'Flask Quickstart Guide',
        resourceUrl: 'https://flask.palletsprojects.com/en/latest/quickstart/',
      },
    ],
  },
  {
    name: 'Spring Boot',
    normalizedName: 'spring boot',
    category: 'Backend',
    aliases: ['springboot', 'spring'],
    learningTrack: [
      {
        title: 'Spring Boot REST Controllers, JPA & Security',
        level: 'Intermediate',
        estimatedHours: 24,
        description: 'Construct enterprise Java microservices with Spring Data JPA and dependency injection.',
        resourceTitle: 'Spring Boot Official Guides',
        resourceUrl: 'https://spring.io/guides',
      },
    ],
  },
  {
    name: 'REST APIs',
    normalizedName: 'rest apis',
    category: 'Backend',
    aliases: ['rest api', 'restful', 'rest', 'api design'],
    learningTrack: [
      {
        title: 'RESTful API Design, HTTP Semantics & Rate Limiting',
        level: 'Intermediate',
        estimatedHours: 10,
        description: 'Design consistent resource endpoints, status codes, pagination, and API security.',
        resourceTitle: 'MDN HTTP Overview',
        resourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
      },
    ],
  },

  // Database
  {
    name: 'MongoDB',
    normalizedName: 'mongodb',
    category: 'Database',
    aliases: ['mongo', 'mongoose', 'mongodb atlas'],
    learningTrack: [
      {
        title: 'MongoDB Document Modeling, Aggregation & Indexing',
        level: 'Intermediate',
        estimatedHours: 14,
        description: 'Model flexible NoSQL schemas, compound indexes, and aggregation pipelines in MongoDB.',
        resourceTitle: 'MongoDB University Free Courses',
        resourceUrl: 'https://learn.mongodb.com/',
      },
    ],
  },
  {
    name: 'MySQL',
    normalizedName: 'mysql',
    category: 'Database',
    aliases: ['sql', 'rdbms'],
    learningTrack: [
      {
        title: 'Relational Schema Normalization & SQL Joins',
        level: 'Beginner',
        estimatedHours: 12,
        description: 'Write complex SQL queries, joins, transactions, and B-tree indexes in MySQL.',
        resourceTitle: 'SQLBolt Interactive Lessons',
        resourceUrl: 'https://sqlbolt.com/',
      },
    ],
  },
  {
    name: 'PostgreSQL',
    normalizedName: 'postgresql',
    category: 'Database',
    aliases: ['postgres', 'psql'],
    learningTrack: [
      {
        title: 'PostgreSQL Indexing, CTEs & JSONB',
        level: 'Intermediate',
        estimatedHours: 14,
        description: 'Leverage window functions, CTEs, transactions, and JSONB indexing in Postgres.',
        resourceTitle: 'PostgreSQL Official Tutorial',
        resourceUrl: 'https://www.postgresql.org/docs/current/tutorial.html',
      },
    ],
  },
  {
    name: 'Firebase',
    normalizedName: 'firebase',
    category: 'Database',
    aliases: ['firestore', 'firebase auth'],
    learningTrack: [
      {
        title: 'Cloud Firestore Security Rules & Real-Time Queries',
        level: 'Beginner',
        estimatedHours: 10,
        description: 'Implement serverless document storage and role-based security rules with Firebase.',
        resourceTitle: 'Firebase Documentation',
        resourceUrl: 'https://firebase.google.com/docs/firestore',
      },
    ],
  },

  // AI and Data
  {
    name: 'Machine Learning',
    normalizedName: 'machine learning',
    category: 'AI and Data',
    aliases: ['ml', 'scikit-learn', 'sklearn', 'supervised learning'],
    learningTrack: [
      {
        title: 'Supervised & Unsupervised ML Pipelines with Scikit-Learn',
        level: 'Intermediate',
        estimatedHours: 24,
        description: 'Train, cross-validate, and evaluate regression, classification, and clustering models.',
        resourceTitle: 'Google Machine Learning Crash Course',
        resourceUrl: 'https://developers.google.com/machine-learning/crash-course',
      },
    ],
  },
  {
    name: 'Deep Learning',
    normalizedName: 'deep learning',
    category: 'AI and Data',
    aliases: ['dl', 'pytorch', 'tensorflow', 'neural networks'],
    learningTrack: [
      {
        title: 'Neural Networks, Backpropagation & PyTorch Training',
        level: 'Advanced',
        estimatedHours: 28,
        description: 'Design CNNs, transformers, and training loops using PyTorch or TensorFlow.',
        resourceTitle: 'PyTorch Official Tutorials',
        resourceUrl: 'https://pytorch.org/tutorials/',
      },
    ],
  },
  {
    name: 'NLP',
    normalizedName: 'nlp',
    category: 'AI and Data',
    aliases: ['natural language processing', 'llm', 'transformers', 'spacy', 'nltk'],
    learningTrack: [
      {
        title: 'Text Processing, Embeddings & Transformer Pipelines',
        level: 'Intermediate',
        estimatedHours: 20,
        description: 'Implement tokenization, semantic similarity, entity extraction, and LLM workflows.',
        resourceTitle: 'Hugging Face NLP Course',
        resourceUrl: 'https://huggingface.co/learn/nlp-course',
      },
    ],
  },
  {
    name: 'Data Analysis',
    normalizedName: 'data analysis',
    category: 'AI and Data',
    aliases: ['pandas', 'numpy', 'excel', 'power bi', 'tableau', 'data visualization'],
    learningTrack: [
      {
        title: 'Exploratory Data Analysis with Pandas & Visualization',
        level: 'Beginner',
        estimatedHours: 16,
        description: 'Clean datasets, compute statistical summaries, and communicate insights visually.',
        resourceTitle: 'Pandas User Guide',
        resourceUrl: 'https://pandas.pydata.org/docs/user_guide/index.html',
      },
    ],
  },
  {
    name: 'Data Science',
    normalizedName: 'data science',
    category: 'AI and Data',
    aliases: ['statistics', 'hypothesis testing', 'a/b testing'],
    learningTrack: [
      {
        title: 'Applied Statistics, Feature Engineering & Experimentation',
        level: 'Intermediate',
        estimatedHours: 20,
        description: 'Apply probability distributions, hypothesis tests, and predictive modeling to real data.',
        resourceTitle: 'Kaggle Learn Data Science',
        resourceUrl: 'https://www.kaggle.com/learn',
      },
    ],
  },

  // Tools & Cloud/DevOps
  {
    name: 'Git',
    normalizedName: 'git',
    category: 'Tools',
    aliases: ['git bash', 'version control'],
    learningTrack: [
      {
        title: 'Git Branching, Rebasing & Collaborative Workflows',
        level: 'Beginner',
        estimatedHours: 6,
        description: 'Manage feature branches, pull requests, merge conflicts, and clean commit histories.',
        resourceTitle: 'Pro Git Book',
        resourceUrl: 'https://git-scm.com/book/en/v2',
      },
    ],
  },
  {
    name: 'GitHub',
    normalizedName: 'github',
    category: 'Tools',
    aliases: ['github actions', 'ci/cd'],
    learningTrack: [
      {
        title: 'GitHub Pull Requests & Automated CI Workflows',
        level: 'Beginner',
        estimatedHours: 6,
        description: 'Collaborate via code reviews, issues, and automated test pipelines on GitHub Actions.',
        resourceTitle: 'GitHub Skills Interactive Courses',
        resourceUrl: 'https://skills.github.com/',
      },
    ],
  },
  {
    name: 'Docker',
    normalizedName: 'docker',
    category: 'Cloud and DevOps',
    aliases: ['containers', 'dockerfile', 'docker-compose'],
    learningTrack: [
      {
        title: 'Containerizing Services with Docker & Compose',
        level: 'Intermediate',
        estimatedHours: 14,
        description: 'Write multi-stage Dockerfiles, manage container networks, and orchestrate local stacks.',
        resourceTitle: 'Docker Official Getting Started',
        resourceUrl: 'https://docs.docker.com/get-started/',
      },
    ],
  },
  {
    name: 'Linux',
    normalizedName: 'linux',
    category: 'Tools',
    aliases: ['ubuntu', 'bash', 'shell scripting'],
    learningTrack: [
      {
        title: 'Linux CLI, Permissions, Processes & Networking',
        level: 'Beginner',
        estimatedHours: 12,
        description: 'Navigate filesystems, manage systemd services, SSH, and shell scripting confidently.',
        resourceTitle: 'Linux Journey',
        resourceUrl: 'https://linuxjourney.com/',
      },
    ],
  },
  {
    name: 'VS Code',
    normalizedName: 'vs code',
    category: 'Tools',
    aliases: ['vscode', 'visual studio code'],
    learningTrack: [
      {
        title: 'VS Code Debugging & Developer Productivity',
        level: 'Beginner',
        estimatedHours: 3,
        description: 'Configure breakpoints, linters, TypeScript language server, and integrated terminals.',
        resourceTitle: 'VS Code Official Docs',
        resourceUrl: 'https://code.visualstudio.com/docs',
      },
    ],
  },
  {
    name: 'Kubernetes',
    normalizedName: 'kubernetes',
    category: 'Cloud and DevOps',
    aliases: ['k8s', 'helm'],
    learningTrack: [
      {
        title: 'Kubernetes Pods, Deployments & Services',
        level: 'Advanced',
        estimatedHours: 22,
        description: 'Deploy and scale containerized workloads across clusters with declarative manifests.',
        resourceTitle: 'Kubernetes Basics',
        resourceUrl: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/',
      },
    ],
  },
  {
    name: 'AWS',
    normalizedName: 'aws',
    category: 'Cloud and DevOps',
    aliases: ['amazon web services', 'ec2', 's3', 'lambda', 'gcp', 'azure', 'cloud'],
    learningTrack: [
      {
        title: 'Cloud Infrastructure Fundamentals (Compute, Storage & IAM)',
        level: 'Intermediate',
        estimatedHours: 18,
        description: 'Deploy scalable cloud services with least-privilege IAM, object storage, and serverless APIs.',
        resourceTitle: 'AWS Skill Builder',
        resourceUrl: 'https://explore.skillbuilder.aws/',
      },
    ],
  },
];

export function normalizeSkillName(input: string): {
  name: string;
  normalizedName: string;
  category: SkillCategory;
  catalogEntry?: CatalogSkill;
} {
  const cleaned = input.trim();
  const lower = cleaned.toLowerCase();
  for (const entry of SKILL_CATALOG) {
    if (entry.normalizedName === lower || entry.aliases.includes(lower)) {
      return {
        name: entry.name,
        normalizedName: entry.normalizedName,
        category: entry.category,
        catalogEntry: entry,
      };
    }
  }
  return {
    name: cleaned,
    normalizedName: lower,
    category: 'Tools',
  };
}

export const INITIAL_INDUSTRY_ROLES: Omit<IndustryRoleRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Frontend Developer',
    slug: 'frontend-developer',
    description: 'Builds accessible, responsive, high-performance user interfaces and client-side web applications.',
    experienceLevel: 'Entry / Intern',
    requiredSkills: [
      { name: 'HTML', category: 'Frontend', weight: 4, importance: 'Critical' },
      { name: 'CSS', category: 'Frontend', weight: 4, importance: 'Critical' },
      { name: 'JavaScript', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'React', category: 'Frontend', weight: 5, importance: 'Critical' },
      { name: 'TypeScript', category: 'Programming Languages', weight: 3, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'High' },
    ],
    preferredSkills: ['REST APIs', 'GitHub', 'VS Code'],
    learningRecommendations: [
      'Build component libraries with accessible keyboard navigation.',
      'Master async state management and REST API error handling.',
    ],
  },
  {
    title: 'Backend Developer',
    slug: 'backend-developer',
    description: 'Designs scalable APIs, authentication systems, database schemas, and server-side business logic.',
    experienceLevel: 'Junior (0-2 yrs)',
    requiredSkills: [
      { name: 'Node.js', category: 'Backend', weight: 5, importance: 'Critical' },
      { name: 'Express.js', category: 'Backend', weight: 4, importance: 'Critical' },
      { name: 'REST APIs', category: 'Backend', weight: 5, importance: 'Critical' },
      { name: 'MongoDB', category: 'Database', weight: 4, importance: 'High' },
      { name: 'PostgreSQL', category: 'Database', weight: 3, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['TypeScript', 'Docker', 'Linux'],
    learningRecommendations: [
      'Implement JWT authentication, rate limiting, and schema validation.',
      'Optimize database indexes and write integration tests for API endpoints.',
    ],
  },
  {
    title: 'Full Stack Developer',
    slug: 'full-stack-developer',
    description: 'Delivers end-to-end web products spanning modern React frontends, Node.js APIs, and database layers.',
    experienceLevel: 'Entry / Intern',
    requiredSkills: [
      { name: 'HTML', category: 'Frontend', weight: 3, importance: 'High' },
      { name: 'CSS', category: 'Frontend', weight: 3, importance: 'High' },
      { name: 'JavaScript', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'React', category: 'Frontend', weight: 5, importance: 'Critical' },
      { name: 'Node.js', category: 'Backend', weight: 5, importance: 'Critical' },
      { name: 'Express.js', category: 'Backend', weight: 4, importance: 'Critical' },
      { name: 'MongoDB', category: 'Database', weight: 4, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'High' },
    ],
    preferredSkills: ['TypeScript', 'Docker', 'REST APIs'],
    learningRecommendations: [
      'Connect React SPA workflows to authenticated Express and MongoDB REST services.',
      'Deploy a full-stack application with environment separation and error monitoring.',
    ],
  },
  {
    title: 'Python Developer',
    slug: 'python-developer',
    description: 'Engineers automation pipelines, backend web services, and data processing scripts in Python.',
    experienceLevel: 'Entry / Intern',
    requiredSkills: [
      { name: 'Python', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'Django', category: 'Backend', weight: 4, importance: 'High' },
      { name: 'Flask', category: 'Backend', weight: 4, importance: 'High' },
      { name: 'PostgreSQL', category: 'Database', weight: 4, importance: 'High' },
      { name: 'REST APIs', category: 'Backend', weight: 4, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['Docker', 'Linux', 'Data Analysis'],
    learningRecommendations: [
      'Practice clean Python typing, pytest unit testing, and ORM query optimization.',
      'Containerize a Flask or Django REST service with Docker.',
    ],
  },
  {
    title: 'Java Developer',
    slug: 'java-developer',
    description: 'Builds resilient enterprise backend services and microservices using Java and Spring Boot.',
    experienceLevel: 'Junior (0-2 yrs)',
    requiredSkills: [
      { name: 'Java', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'Spring Boot', category: 'Backend', weight: 5, importance: 'Critical' },
      { name: 'MySQL', category: 'Database', weight: 4, importance: 'High' },
      { name: 'REST APIs', category: 'Backend', weight: 4, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['Docker', 'PostgreSQL', 'Linux'],
    learningRecommendations: [
      'Build Spring Boot services with Spring Data JPA and validation annotations.',
      'Understand JVM memory management and multithreading basics.',
    ],
  },
  {
    title: 'Data Analyst',
    slug: 'data-analyst',
    description: 'Transforms raw operational datasets into decision-ready dashboards, SQL reports, and statistical insights.',
    experienceLevel: 'Entry / Intern',
    requiredSkills: [
      { name: 'Python', category: 'Programming Languages', weight: 4, importance: 'High' },
      { name: 'Data Analysis', category: 'AI and Data', weight: 5, importance: 'Critical' },
      { name: 'MySQL', category: 'Database', weight: 5, importance: 'Critical' },
      { name: 'Data Science', category: 'AI and Data', weight: 4, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 2, importance: 'Medium' },
    ],
    preferredSkills: ['PostgreSQL', 'MongoDB'],
    learningRecommendations: [
      'Master SQL window functions, CTEs, and cohort retention analysis.',
      'Create reproducible exploratory notebooks in Pandas with clear visual narratives.',
    ],
  },
  {
    title: 'Machine Learning Engineer',
    slug: 'machine-learning-engineer',
    description: 'Develops, trains, evaluates, and deploys predictive machine learning models in production pipelines.',
    experienceLevel: 'Junior (0-2 yrs)',
    requiredSkills: [
      { name: 'Python', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'Machine Learning', category: 'AI and Data', weight: 5, importance: 'Critical' },
      { name: 'Data Analysis', category: 'AI and Data', weight: 4, importance: 'High' },
      { name: 'Deep Learning', category: 'AI and Data', weight: 4, importance: 'High' },
      { name: 'Docker', category: 'Cloud and DevOps', weight: 3, importance: 'Medium' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['Flask', 'PostgreSQL', 'AWS'],
    learningRecommendations: [
      'Build end-to-end feature pipelines with proper train/validation split discipline.',
      'Wrap trained models behind reproducible FastAPI or Flask inference services.',
    ],
  },
  {
    title: 'AI Engineer',
    slug: 'ai-engineer',
    description: 'Integrates foundation models, NLP pipelines, semantic search, and structured evaluation into software products.',
    experienceLevel: 'Junior (0-2 yrs)',
    requiredSkills: [
      { name: 'Python', category: 'Programming Languages', weight: 5, importance: 'Critical' },
      { name: 'NLP', category: 'AI and Data', weight: 5, importance: 'Critical' },
      { name: 'Machine Learning', category: 'AI and Data', weight: 4, importance: 'High' },
      { name: 'REST APIs', category: 'Backend', weight: 4, importance: 'High' },
      { name: 'TypeScript', category: 'Programming Languages', weight: 3, importance: 'Medium' },
      { name: 'Git', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['Node.js', 'Deep Learning', 'Docker'],
    learningRecommendations: [
      'Design structured JSON schema extraction and deterministic fallbacks for AI features.',
      'Evaluate retrieval quality and latency budgets on real user inputs.',
    ],
  },
  {
    title: 'Software Engineer',
    slug: 'software-engineer',
    description: 'Solves core systems and application engineering challenges using strong data structures, algorithms, and clean architecture.',
    experienceLevel: 'Entry / Intern',
    requiredSkills: [
      { name: 'C++', category: 'Programming Languages', weight: 4, importance: 'High' },
      { name: 'Java', category: 'Programming Languages', weight: 4, importance: 'High' },
      { name: 'Python', category: 'Programming Languages', weight: 4, importance: 'High' },
      { name: 'MySQL', category: 'Database', weight: 4, importance: 'High' },
      { name: 'Git', category: 'Tools', weight: 4, importance: 'Critical' },
      { name: 'Linux', category: 'Tools', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['JavaScript', 'Docker', 'REST APIs'],
    learningRecommendations: [
      'Strengthen algorithmic complexity analysis, modular code design, and automated testing.',
      'Contribute via structured Git pull requests and code reviews.',
    ],
  },
  {
    title: 'DevOps Engineer',
    slug: 'devops-engineer',
    description: 'Automates CI/CD pipelines, containerized deployments, cloud infrastructure, and system observability.',
    experienceLevel: 'Junior (0-2 yrs)',
    requiredSkills: [
      { name: 'Linux', category: 'Tools', weight: 5, importance: 'Critical' },
      { name: 'Docker', category: 'Cloud and DevOps', weight: 5, importance: 'Critical' },
      { name: 'Kubernetes', category: 'Cloud and DevOps', weight: 4, importance: 'High' },
      { name: 'AWS', category: 'Cloud and DevOps', weight: 5, importance: 'Critical' },
      { name: 'Git', category: 'Tools', weight: 4, importance: 'High' },
      { name: 'Python', category: 'Programming Languages', weight: 3, importance: 'Medium' },
    ],
    preferredSkills: ['GitHub', 'Node.js'],
    learningRecommendations: [
      'Automate build, lint, test, and container deployment workflows in CI/CD.',
      'Practice Linux networking, IAM least-privilege rules, and infrastructure as code.',
    ],
  },
];

export const INITIAL_COLLEGES: Omit<CollegeRecord, 'id' | 'createdAt'>[] = [
  {
    name: 'National Institute of Technology',
    code: 'NIT-TECH',
    city: 'Bengaluru',
    departments: ['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication', 'Artificial Intelligence & Data Science'],
  },
  {
    name: 'Indian Institute of Information Technology',
    code: 'IIIT-INNOV',
    city: 'Hyderabad',
    departments: ['Computer Science & Engineering', 'Data Science & Engineering', 'Software Systems'],
  },
];

export const INITIAL_SAMPLE_OPPORTUNITIES: Omit<OpportunityRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Full Stack Engineering Intern',
    company: 'CloudForge Systems',
    location: 'Bengaluru, India',
    workMode: 'Hybrid',
    type: 'Internship',
    experienceLevel: '0-1 years / Pre-final & Final Year',
    compensationRange: 'INR 35,000 / month',
    description:
      'Sample opportunity demonstrating how SKILLMAP matches full-stack student profiles against React, Node.js, Express, and MongoDB requirements.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'Git'],
    preferredSkills: ['TypeScript', 'Docker'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
  {
    title: 'Junior Frontend Engineer',
    company: 'Veridian Analytics',
    location: 'Pune, India',
    workMode: 'Remote',
    type: 'Full-Time',
    experienceLevel: '0-2 years',
    compensationRange: 'INR 7.5 - 10.5 LPA',
    description:
      'Sample listing for frontend engineers focused on accessible design systems, TypeScript, and interactive data visualization dashboards.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Git'],
    preferredSkills: ['REST APIs', 'GitHub'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
  {
    title: 'AI & NLP Engineering Intern',
    company: 'LexisMind Labs',
    location: 'Hyderabad, India',
    workMode: 'Hybrid',
    type: 'Internship',
    experienceLevel: '0-1 years',
    compensationRange: 'INR 40,000 / month',
    description:
      'Sample opportunity for students building document parsing, structured entity extraction, and applied machine learning pipelines.',
    requiredSkills: ['Python', 'NLP', 'Machine Learning', 'REST APIs', 'Git'],
    preferredSkills: ['Deep Learning', 'Docker'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
  {
    title: 'Data Analyst Trainee',
    company: 'MetricPulse Commerce',
    location: 'Gurugram, India',
    workMode: 'On-site',
    type: 'Full-Time',
    experienceLevel: 'Fresh Graduate',
    compensationRange: 'INR 6.0 - 8.0 LPA',
    description:
      'Sample opportunity focused on SQL cohort reporting, Python exploratory analysis, and business KPI modeling.',
    requiredSkills: ['Python', 'Data Analysis', 'MySQL', 'Data Science'],
    preferredSkills: ['PostgreSQL', 'Git'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
  {
    title: 'Backend & Cloud Intern',
    company: 'ScaleGrid Infrastructure',
    location: 'Chennai, India',
    workMode: 'Remote',
    type: 'Internship',
    experienceLevel: '0-1 years',
    compensationRange: 'INR 30,000 / month',
    description:
      'Sample opportunity for backend and DevOps-oriented students building containerized REST services and automated CI workflows.',
    requiredSkills: ['Node.js', 'REST APIs', 'Docker', 'Linux', 'Git'],
    preferredSkills: ['AWS', 'MongoDB', 'Kubernetes'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
  {
    title: 'Java Spring Boot Associate',
    company: 'FinCore Enterprise Tech',
    location: 'Bengaluru, India',
    workMode: 'Hybrid',
    type: 'Full-Time',
    experienceLevel: '0-2 years',
    compensationRange: 'INR 8.0 - 11.0 LPA',
    description:
      'Sample listing for Java developers building secure banking microservices with Spring Boot and relational databases.',
    requiredSkills: ['Java', 'Spring Boot', 'MySQL', 'REST APIs', 'Git'],
    preferredSkills: ['Docker', 'PostgreSQL'],
    isSampleData: true,
    sourceLabel: 'Sample Opportunity (Demo Dataset)',
    status: 'Active',
  },
];
