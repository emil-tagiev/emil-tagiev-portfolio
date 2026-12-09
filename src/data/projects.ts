import type { Route } from '../lib/router';

export interface Project {
  id: '01' | '02' | '03';
  route: Route;
  number: string;
  short: string;
  title: string;
  summary: string;
  description: string[];
  tech: string[];
  /** Facts taken from the project description, shown as highlights. */
  facts: { value: string; label: string }[];
  challenge?: string;
  /** YouTube video id. To change a video, paste the new id or full URL here. */
  video: string;
  /**
   * Optional photo or screenshot of the project (import it from src/assets).
   * Without one, the project card shows a still from the project's video.
   */
  image?: string;
  /** Marks a video link that still needs replacing. Set to false once updated. */
  videoIsPlaceholder?: boolean;
  /** The video was filmed upright (9:16), so its card preview is shown as a tall frame. */
  verticalVideo?: boolean;
  /** Second of the video where the card's hover preview starts (default 0). */
  previewStart?: number;
  /** Accent colour used by the project's 3D object and page. */
  color: string;
}

/** Accepts a bare id or any youtu.be / youtube.com URL. */
export function youTubeId(input: string): string {
  const m = input.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : input;
}

/**
 * Image sources for a project card, best first: the project's own photo if
 * there is one, then YouTube's stills of its video (the largest size is not
 * generated for every upload, so smaller ones follow as fallbacks).
 */
export function projectImages(p: Project): string[] {
  const id = youTubeId(p.video);
  const stills = ['maxresdefault', 'sddefault', 'hqdefault'].map((q) => `https://i.ytimg.com/vi/${id}/${q}.jpg`);
  return p.image ? [p.image, ...stills] : stills;
}

export const projects: Project[] = [
  {
    id: '01',
    route: 'project-01',
    number: 'Project 01',
    short: 'Digital Logic Gates',
    title: 'Building Fundamental Logic Gates with Transistors',
    summary: 'NOT, AND and OR gates built on a breadboard from transistors, resistors, pushbuttons and LEDs.',
    description: [
      'For this project, we constructed three fundamental digital logic gates (NOT, AND, and OR) using a breadboard and basic electronic components.',
      'We worked with transistors, resistors, pushbuttons, and LEDs to demonstrate how each gate operates.',
      'After assembling the circuits, we tested their functionality and recorded a step-by-step demonstration explaining the construction process and the underlying logic behind each gate.',
    ],
    tech: ['Digital Logic', 'Transistors', 'Resistors', 'Breadboard', 'LEDs', 'Pushbuttons'],
    facts: [
      { value: '3', label: 'logic gates built: NOT, AND, OR' },
      { value: '4', label: 'component types: transistors, resistors, pushbuttons, LEDs' },
      { value: '1', label: 'step-by-step video demonstration' },
    ],
    video: 'https://youtu.be/XF2Tkgxbxrs',
    verticalVideo: true,
    color: '#5aa9ff',
  },
  {
    id: '02',
    route: 'project-02',
    number: 'Project 02',
    short: 'Hour of Code at School No. 60',
    title: 'Introducing Programming Through Hour of Code',
    summary: 'A team-run Hour of Code event that guided 30 school students through their first programming activities.',
    description: [
      'As part of a team project, we organized and conducted an Hour of Code educational event at School No. 60.',
      'Our goal was to introduce school students to the fundamentals of programming in an accessible and engaging way.',
      'We guided 30 students through introductory programming activities using Microsoft MakeCode. At the end of the event, every participant received a certificate.',
      'We also documented the entire experience by recording and editing a video covering the preparation, event activities, and lessons we learned from organizing the initiative.',
    ],
    tech: ['Microsoft MakeCode', 'Programming Fundamentals', 'Educational Technology', 'Video Production', 'Teamwork'],
    facts: [
      { value: '30', label: 'students introduced to programming' },
      { value: '30', label: 'certificates — one for every participant' },
      { value: '1', label: 'event at School No. 60, documented on video' },
    ],
    video: 'https://youtu.be/U7KrSY15t5w?si=j1KT0Cvz1xYRMRzR',
    color: '#8f7dff',
  },
  {
    id: '03',
    route: 'project-03',
    number: 'Project 03',
    short: 'LEGO Mindstorms EV3 Robot',
    title: 'Developing an Autonomous Line-Following Robot',
    summary: 'A LEGO Mindstorms EV3 robot programmed in JavaScript to detect and follow a path on its own.',
    description: [
      'For this project, we programmed a LEGO Mindstorms EV3 robot to detect and autonomously follow a predefined path.',
      'The program was developed using JavaScript in Microsoft MakeCode, with comments explaining the code and its functionality.',
      'We conducted multiple testing sessions in the MakerSpace to improve the robot’s movement and tracking accuracy.',
      'We tested the robot on two different line surfaces and recorded a demonstration showing its performance.',
    ],
    challenge:
      'One of the main challenges was achieving smooth and consistent movement while preventing unnecessary shaking and repeated corrections when detecting the black line.',
    tech: ['LEGO Mindstorms EV3', 'JavaScript', 'Microsoft MakeCode', 'Robotics', 'Line Detection', 'Autonomous Navigation'],
    facts: [
      { value: '2', label: 'line surfaces tested' },
      { value: 'JS', label: 'JavaScript in Microsoft MakeCode, with comments' },
      { value: '1', label: 'recorded performance demonstration' },
    ],
    video: 'https://youtu.be/Fp0fmm4t4a4',
    videoIsPlaceholder: false,
    color: '#3fd0c9',
  },
];

export const projectByRoute = (route: Route) => projects.find((p) => p.route === route);
