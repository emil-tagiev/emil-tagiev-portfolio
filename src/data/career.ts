export interface CloudTech {
  id: string;
  name: string;
  group: 'Cloud platform' | 'Containers' | 'Automation';
  what: string;
  why: string;
  /** Depth on the map: 0 (far, small, slow parallax) – 1 (near). */
  z: number;
}

/**
 * Technologies Emil is interested in learning — not skills or certifications.
 */
export const cloudTech: CloudTech[] = [
  {
    id: 'aws',
    name: 'AWS',
    group: 'Cloud platform',
    what: 'Amazon Web Services: compute, storage, databases and networking on demand.',
    why: 'It’s one of the most widely used cloud platforms, so it’s a natural place to start learning how cloud services fit together.',
    z: 0.9,
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    group: 'Cloud platform',
    what: 'Microsoft’s cloud platform for building, deploying and managing applications.',
    why: 'Comparing how different providers solve the same problems helps me understand cloud concepts beyond a single vendor.',
    z: 0.45,
  },
  {
    id: 'gcp',
    name: 'Google Cloud',
    group: 'Cloud platform',
    what: 'Google’s cloud platform, known for its data, analytics and machine-learning services.',
    why: 'It sits where my two main interests meet: cloud infrastructure and machine learning.',
    z: 0.8,
  },
  {
    id: 'docker',
    name: 'Docker',
    group: 'Containers',
    what: 'Packages an application with everything it needs into a container that runs the same everywhere.',
    why: 'Containers solve the “it works on my machine” problem — a simple idea with a big effect on how software is shipped.',
    z: 0.55,
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    group: 'Containers',
    what: 'Orchestrates many containers: scheduling, scaling and restarting them automatically.',
    why: 'I want to understand how large systems stay reliable when individual parts fail.',
    z: 1,
  },
  {
    id: 'terraform',
    name: 'Terraform',
    group: 'Automation',
    what: 'Describes cloud infrastructure in code files that can be versioned, reviewed and reused.',
    why: 'Defining servers and networks as code makes infrastructure repeatable — an idea at the centre of DevOps.',
    z: 0.95,
  },
  {
    id: 'cicd',
    name: 'CI/CD',
    group: 'Automation',
    what: 'Continuous integration and delivery: building, testing and deploying code automatically on every change.',
    why: 'Automation that catches problems early and makes releases routine is exactly the kind of engineering I want to do.',
    z: 0.6,
  },
  {
    id: 'iac',
    name: 'Infrastructure as Code',
    group: 'Automation',
    what: 'Managing infrastructure through code and configuration files instead of manual setup.',
    why: 'It turns infrastructure into something you can review, test and roll back — just like software.',
    z: 0.4,
  },
];

export const careerFocus = [
  'Cloud infrastructure',
  'Automation',
  'Infrastructure as Code (IaC)',
  'AWS, Azure and Google Cloud',
  'Docker and Kubernetes',
  'CI/CD pipelines',
  'System reliability and scalability',
];
