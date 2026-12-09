export interface CloudTech {
  id: string;
  name: string;
  group: 'Cloud platform' | 'Containers' | 'Automation';
  /** One line: what it is (also shown as the hover tooltip). */
  what: string;
  /** What it is used for — shown in the terminal window. */
  uses: string[];
  /** Why Emil wants to learn it. */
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
    uses: [
      'Running websites and apps on virtual servers (EC2)',
      'Storing files, images and backups (S3)',
      'Managed databases, without running your own database server (RDS, DynamoDB)',
      'Running code only when it is needed, with no servers to manage (Lambda)',
    ],
    why: 'It’s one of the most widely used cloud platforms, so it’s a natural place to start learning how cloud services fit together.',
    z: 0.9,
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    group: 'Cloud platform',
    what: 'Microsoft’s cloud platform for building, deploying and managing applications.',
    uses: [
      'Hosting web apps and virtual machines',
      'Sign-in and user accounts for organisations that use Microsoft tools (Microsoft Entra ID)',
      'Connecting a company’s own servers with the cloud (hybrid setups)',
      'AI and machine-learning services (Azure AI)',
    ],
    why: 'Comparing how different providers solve the same problems helps me understand cloud concepts beyond a single vendor.',
    z: 0.45,
  },
  {
    id: 'gcp',
    name: 'Google Cloud',
    group: 'Cloud platform',
    what: 'Google’s cloud platform, known for its data, analytics and machine-learning services.',
    uses: [
      'Analysing very large datasets with SQL (BigQuery)',
      'Training and deploying machine-learning models (Vertex AI)',
      'Running containers (Google Kubernetes Engine, Cloud Run)',
      'Hosting apps and APIs that scale with traffic',
    ],
    why: 'It sits where my two main interests meet: cloud infrastructure and machine learning.',
    z: 0.8,
  },
  {
    id: 'docker',
    name: 'Docker',
    group: 'Containers',
    what: 'Packages an application with everything it needs into a container that runs the same everywhere.',
    uses: [
      'Packaging an app with its libraries and settings into one image',
      'Running exactly the same container on a laptop, a test server and in the cloud',
      'Starting databases and other services locally in seconds',
      'The building block for Kubernetes and CI/CD pipelines',
    ],
    why: 'Containers solve the “it works on my machine” problem — a simple idea with a big effect on how software is shipped.',
    z: 0.55,
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    group: 'Containers',
    what: 'Orchestrates many containers: scheduling, scaling and restarting them automatically.',
    uses: [
      'Running many containers across a group of machines (a cluster)',
      'Scaling an app up or down as traffic changes',
      'Restarting or replacing containers that fail',
      'Rolling out new versions without downtime',
    ],
    why: 'I want to understand how large systems stay reliable when individual parts fail.',
    z: 1,
  },
  {
    id: 'terraform',
    name: 'Terraform',
    group: 'Automation',
    what: 'Describes cloud infrastructure in code files that can be versioned, reviewed and reused.',
    uses: [
      'Creating servers, networks and databases from configuration files',
      'Keeping development, testing and production environments identical',
      'Previewing every change before it is applied (terraform plan)',
      'Working with AWS, Azure, Google Cloud and many other providers',
    ],
    why: 'Defining servers and networks as code makes infrastructure repeatable — an idea at the centre of DevOps.',
    z: 0.95,
  },
  {
    id: 'cicd',
    name: 'CI/CD',
    group: 'Automation',
    what: 'Continuous integration and delivery: building, testing and deploying code automatically on every change.',
    uses: [
      'Running automated tests every time code is pushed',
      'Building and packaging the app automatically',
      'Deploying new versions to servers or the cloud',
      'Common tools: GitHub Actions, GitLab CI/CD, Jenkins',
    ],
    why: 'Automation that catches problems early and makes releases routine is exactly the kind of engineering I want to do.',
    z: 0.6,
  },
  {
    id: 'iac',
    name: 'Infrastructure as Code',
    group: 'Automation',
    what: 'Managing infrastructure through code and configuration files instead of manual setup.',
    uses: [
      'Recreating a whole environment from code, for example after a failure',
      'Reviewing infrastructure changes like code, before they go live',
      'Avoiding servers that were configured by hand and can’t be rebuilt',
      'Common tools: Terraform, AWS CloudFormation, Pulumi, Ansible',
    ],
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
