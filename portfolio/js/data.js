// ============================================================
// PORTFOLIO CONTENT — Single source of truth
// Dzikri Faza Hauna Kusnadi
// ------------------------------------------------------------
// EDIT CONTENT HERE. Everything rendered on the page (stats,
// education, experience, certifications, skills, projects,
// organizations, awards, contact) comes from the objects below.
// Source: cv/CV - Dzikri Faza.pdf + github.com/dzikrifazahk
// ============================================================

export const profile = {
  name: "Dzikri Faza Hauna Kusnadi",
  shortName: "Dzikri Faza",
  tagline: "AI Engineer & Data Scientist",
  resume: "resume/CV-Dzikri-Faza.pdf",
};

// Hero counters — keep numbers consistent everywhere via these.
export const stats = [
  { value: 3, label: "Years Experience", suffix: "+" },
  { value: 3000, label: "Employees Served by Astrid AI", suffix: "+" },
  { value: 90, label: "Questions Resolved w/o HR", suffix: "%" },
];

export const education = [
  {
    badge: "Bachelor",
    badgeClass: "bachelors",
    period: "Aug 2020 – Oct 2023",
    degree: "Bachelor of Software Engineering",
    school: "Politeknik Negeri Indramayu",
    gpa: "GPA: 3.81 / 4.00",
    details: [
      { label: "Recognition", text: "Best graduate award in the competition field (2024)" },
      { label: "Bangkit Academy", text: "Mobile Development graduate; capstone FreshGrocie picked as a Go To Best Project" },
    ],
    courses: [],
  },
  {
    badge: "Vocational",
    badgeClass: "masters",
    period: "Jan 2017 – Jun 2020",
    degree: "Software Engineering",
    school: "SMK Negeri 7 Baleendah",
    gpa: "Final Score: 85.54 / 100",
    details: [],
    courses: [],
  },
];

// Experience. `projects` is optional; when present, an expandable
// "View details" section is rendered. Use plain text; the renderer escapes it.
export const experience = [
  {
    current: true,
    icon: "🤖",
    title: "Data Scientist",
    org: "PT. Indosat Ooredoo Hutchison (IOH)",
    period: "Jan 2025 – Present",
    badge: "Current Position",
    summary:
      "Designed and built Astrid AI, an LLM-powered HR AI agent available to 3,000+ employees (HRIS & HR " +
      "Analytics). Astrid resolves ~90% of employee questions without HR team involvement and handles " +
      "1,000+ requests per day in production.",
    highlights: ["AI Agents", "RAG", "HR Document Automation", "System Integration", "Production Deployment"],
    toggleLabel: "Key Work",
    projects: [
      {
        title: "AI Agents",
        body: [{ text: "Built Astrid's AI agents with Python, LangGraph, LangChain, and Microsoft Copilot Studio." }],
        impact: "~90% of employee questions resolved without HR team involvement",
      },
      {
        title: "Retrieval-Augmented Generation",
        body: [{ text: "Implemented RAG across HR policies, employee guides, and HRIS data, so answers are grounded in company sources." }],
      },
      {
        title: "HR Document Automation",
        body: [{ text: "Automated reference letters and salary letters." }],
        impact: "~90% less time to create each letter",
      },
      {
        title: "System Integration",
        body: [{ text: "Connected Astrid with Microsoft Teams, HRIS, Power Automate, Yellow.ai, and Twilio (WhatsApp, SMS, voice) for end-to-end workflows such as employee check-in/check-out." }],
      },
      {
        title: "Production Deployment",
        body: [{ text: "Deployed Astrid to production with Docker and Microsoft Azure." }],
        impact: "1,000+ requests per day with zero reported downtime",
      },
    ],
  },
  {
    icon: "🏥",
    title: "Full Stack Developer",
    org: "PT. Penta Indotek Mandiri",
    period: "Jan 2024 – Jan 2025",
    summary:
      "Built healthcare applications connecting laboratories and health information systems with 200+ " +
      "medical devices.",
    highlights: ["Laboratory Information System", "Health Data Bridging", "e-MCU", "DevOps & UI/UX"],
    toggleLabel: "Key Projects",
    projects: [
      {
        title: "Laboratory Information System (LIS)",
        body: [{ text: "Integrated 200+ medical devices into the laboratory information system." }],
        impact: "~90% less manual data entry",
      },
      {
        title: "Health Data Bridging",
        body: [{ text: "Connected hospital and community health center systems (SIMRS, ePuskesmas, Jakpus, SATUSEHAT), so patient data is entered only once." }],
      },
      {
        title: "e-MCU",
        body: [{ text: "Built a digital medical check-up application." }],
        impact: "~75% faster reporting",
      },
      {
        title: "Cervical Cancer Detection App",
        body: [{ text: "Built a detection support app integrated with the examination device." }],
        impact: "~75% fewer manual screening steps",
      },
      {
        title: "DevOps & Design",
        body: [{ text: "Managed on-premise servers, built a monitoring dashboard, and designed web/mobile UI/UX." }],
      },
    ],
  },
  {
    icon: "🏦",
    title: "Full Stack Developer",
    org: "BTPN Syariah",
    period: "Dec 2023 – Jan 2024",
    badge: "Project-Based Virtual Internship",
    summary:
      "Developed scalable, secure backend APIs in Golang and business logic supporting multiple applications, " +
      "and built responsive, dynamic interfaces in Vue.js, integrating both into full-stack web solutions.",
    highlights: ["Golang", "Vue.js", "REST APIs"],
  },
  {
    icon: "⚙️",
    title: "Backend Developer",
    org: "PT. Applimetis Parama Solusi",
    period: "Jul 2023 – Dec 2023",
    summary:
      "Developed healthcare web solutions: integration web services (SATUSEHAT / SIMRS / SIMPUS), a hospital " +
      "queue management system, and a project monitoring application for real-time tracking and " +
      "collaboration. Focused on backend APIs and business logic, and designed high-fidelity UI/UX for web " +
      "and mobile.",
    highlights: ["Healthcare Integration", "Queue Management", "Backend APIs", "UI/UX"],
  },
];

export const certifications = [
  { year: 2024, title: "Automation Developer Associate Training (v2022.10)", issuer: "UiPath Academy", tags: ["RPA", "UiPath"] },
  { year: 2024, title: "Front End Developer with ReactJS", issuer: "SMKDEV Bootcamp Scholarship, Batch 2", tags: ["React"] },
  { year: 2023, title: "Fullstack Developer with Golang & NuxtJS", issuer: "Build With Angga", tags: ["Golang", "NuxtJS"] },
  { year: 2023, title: "Backend Developer with Golang, Java", issuer: "Rakamin", tags: ["Golang", "Java"] },
  { year: 2023, title: "Fintech Foundation Flex Program", issuer: "Digital Talent Scholarship", tags: ["Fintech"] },
  { year: 2022, title: "Solid Programming", issuer: "Dicoding", tags: ["SOLID", "Clean Code"] },
  { year: 2022, title: "Fundamental Android Developer", issuer: "Dicoding", tags: ["Android"] },
  { year: 2022, title: "Fundamental Kotlin", issuer: "Dicoding", tags: ["Kotlin"] },
];

export const skills = [
  {
    icon: "🤖",
    title: "AI Agents & Conversational AI",
    tags: [
      "AI Agent & Chatbot Development", "Conversational AI", "LangGraph", "LangChain",
      "Retrieval-Augmented Generation (RAG)", "Prompt Engineering", "Microsoft Copilot Studio",
      "Yellow.ai", "Vertex AI", "Gemini Enterprise",
    ],
  },
  {
    icon: "📊",
    title: "Data & Machine Learning",
    tags: ["Python", "Data Analysis", "Machine Learning", "HR Analytics"],
  },
  {
    icon: "🔁",
    title: "Automation & Integration",
    tags: [
      "Workflow Automation", "Microsoft Power Automate", "Robotic Process Automation (RPA)", "UiPath",
      "API Integration", "Twilio (WhatsApp, SMS, Voice)", "Microsoft Teams", "HRIS",
    ],
  },
  {
    icon: "🧩",
    title: "Backend Development",
    tags: ["TypeScript", "JavaScript", "Golang", "Java", "PHP", "NestJS", "Express", "Laravel", "REST APIs"],
  },
  {
    icon: "🖥️",
    title: "Frontend & Mobile",
    tags: ["ReactJS", "NextJS", "NuxtJS", "Vue.js", "Kotlin / Android", "Flutter", "Figma (UI/UX)"],
  },
  {
    icon: "☁️",
    title: "Cloud & DevOps",
    tags: ["Google Cloud Platform", "Microsoft Azure", "Microsoft 365", "Docker", "Cloudflare", "On-Premise Servers", "Monitoring Dashboards"],
  },
  {
    icon: "🏥",
    title: "Healthcare Systems",
    tags: ["SATUSEHAT", "SIMRS", "ePuskesmas", "SIMPUS", "Laboratory Information System", "Medical Device Integration"],
  },
  {
    icon: "🤝",
    title: "Soft Skills",
    tags: ["Fast Learning", "Time Management", "Leadership", "Critical Thinking", "Teamwork", "Adaptability"],
  },
];

// Project showcase, grouped by tab category.
export const projectCategories = [
  { id: "ai", label: "AI Agents" },
  { id: "health", label: "Healthcare Systems" },
  { id: "builds", label: "Hackathon & Side Builds" },
];

export const projects = [
  {
    category: "ai",
    visual: { type: "chat" },
    title: "Astrid AI — HR AI Agent at Indosat Ooredoo Hutchison",
    desc: [
      "An LLM-powered HR agent for 3,000+ employees. Its agents (LangGraph, LangChain, Copilot Studio) " +
        "answer from HR policies, employee guides, and HRIS data through RAG, generate reference and salary " +
        "letters, and run end-to-end workflows such as check-in/check-out across Microsoft Teams, WhatsApp, " +
        "SMS, and voice.",
    ],
    metrics: [
      { value: "~90%", label: "Resolved w/o HR" },
      { value: "1,000+", label: "Requests / Day" },
      { value: "0", label: "Reported Downtime" },
    ],
    tech: ["Python", "LangGraph", "LangChain", "Copilot Studio", "Power Automate", "Yellow.ai", "Twilio", "Docker", "Azure"],
  },
  {
    category: "health",
    visual: { type: "gauge" },
    title: "Laboratory Information System & Health Data Bridging",
    desc: [
      "A laboratory information system integrated with 200+ medical devices, plus bridging between hospital " +
        "and community health center systems (SIMRS, ePuskesmas, Jakpus, SATUSEHAT) so patient data is " +
        "entered only once.",
    ],
    metrics: [
      { value: "200+", label: "Devices Integrated" },
      { value: "~90%", label: "Less Manual Entry" },
      { value: "1×", label: "Patient Data Entry" },
    ],
    tech: ["Device Integration", "SATUSEHAT", "SIMRS", "ePuskesmas", "REST APIs"],
  },
  {
    category: "health",
    visual: { type: "detect" },
    title: "Cervical Cancer Detection App & e-MCU",
    desc: [
      "A cervical cancer detection support app integrated with the examination device, and a digital " +
        "medical check-up (e-MCU) app that speeds up reporting.",
    ],
    metrics: [
      { value: "~75%", label: "Fewer Screening Steps" },
      { value: "~75%", label: "Faster MCU Reporting" },
    ],
    tech: ["Full Stack", "Device Integration", "UI/UX"],
  },
  {
    category: "builds",
    visual: { type: "bars" },
    title: "Hoax Slasher",
    desc: [
      "A hoax-detection platform built as separate frontend (Next.js / Vue), backend (TypeScript), and " +
        "machine learning repositories.",
    ],
    metrics: [
      { value: "3", label: "Repos: FE · BE · ML" },
    ],
    tech: ["Next.js", "Vue", "TypeScript", "Machine Learning"],
    link: "https://github.com/dzikrifazahk/hoax-slasher-fe",
  },
  {
    category: "builds",
    visual: { type: "chat" },
    title: "FreshGrocie — Bangkit 2023 Capstone",
    desc: [
      "A grocery app built by a six-person team at Bangkit Academy (mobile, ML, and cloud tracks); I " +
        "worked as a mobile developer. Selected as a Go To Best Project.",
    ],
    metrics: [
      { value: "Best", label: "Go To Best Project" },
      { value: "6", label: "Team Members" },
    ],
    tech: ["Android", "Kotlin", "Machine Learning", "Cloud"],
    link: "https://github.com/dzikrifazahk/FreshGrocie",
  },
];

export const organizations = [
  {
    title: "Sahabit Member",
    org: "Sahabat Museum Konferensi Asia Afrika (SMKAA)",
    period: "Jan 2022 – Aug 2022",
    desc: "Managed live streaming for events and oversaw the museum's mobile application, and helped organize and run programs at the Asian-African Conference Museum.",
  },
  {
    title: "Head of Competition Subdivision",
    org: "Himpunan Teknik Informatika, Politeknik Negeri Indramayu",
    period: "Feb 2021 – Feb 2022",
    desc: "Motivated students to enter contests, organized training and workshops, coordinated with faculty and external partners for resources and sponsorships, and managed participation in regional and national competitions.",
  },
  {
    title: "Member of Information and Communication",
    org: "Robotika Politeknik Negeri Indramayu",
    period: "Feb 2021 – Feb 2022",
    desc: "Organized training and workshops, coordinated with faculty and external partners, and managed participation in regional and national competitions.",
  },
];

export const awards = [
  { cls: "gold", medal: "🥇", title: "1st Winner", org: "Hackathon KMIPN VI", desc: "Kompetisi Mahasiswa Informatika Politeknik Nasional", year: "2024" },
  { cls: "silver", medal: "🥈", title: "2nd Winner", org: "ICStar Hackathon", year: "2024" },
  { cls: "scholarship", medal: "🎓", title: "Best Graduate", org: "Politeknik Negeri Indramayu", desc: "Best graduate award in the competition field", year: "2024" },
  { cls: "gold", medal: "🥇", title: "1st Winner", org: "Vacathon", desc: "Dinas Pariwisata Bandung", year: "2022" },
  { cls: "bronze", medal: "🥉", title: "3rd Winner", org: "Hackathon ATR/BPN Ministry", desc: "Ministry of Agrarian Affairs and Spatial Planning", year: "2022" },
  { cls: "scholarship", medal: "🏅", title: "4th Winner", org: "Hackathon KMIPN V", desc: "Kompetisi Mahasiswa Informatika Politeknik Nasional", year: "2023" },
  { cls: "scholarship", medal: "🏅", title: "4th Winner", org: "Election Hackathon", year: "2023" },
  { cls: "scholarship", medal: "🏁", title: "Top 7 Finalist", org: "Hackathon KMIPN IV", desc: "Kompetisi Mahasiswa Informatika Politeknik Nasional", year: "2023" },
  { cls: "scholarship", medal: "🏁", title: "Top 10 Finalist", org: "IoT Technocorner", desc: "Universitas Gadjah Mada", year: "2022" },
  { cls: "scholarship", medal: "🏁", title: "Finalist", org: "Ambassador of Business Edupreneur", desc: "Business Plan category", year: "2022" },
  { cls: "scholarship", medal: "🏁", title: "Finalist", org: "Hackathon Indonesia Digital Tribe", year: "2021" },
  { cls: "scholarship", medal: "🏁", title: "Finalist", org: "Kontes Robot SAR Indonesia (KRSRI)", desc: "National Robotic Competition Indonesia", year: "2020" },
];

export const contacts = [
  { type: "email", title: "Email", text: "dzikrifazahk@gmail.com", href: "mailto:dzikrifazahk@gmail.com" },
  { type: "linkedin", title: "LinkedIn", text: "linkedin.com/in/dzikrifazahk", href: "https://www.linkedin.com/in/dzikrifazahk/" },
  { type: "github", title: "GitHub", text: "github.com/dzikrifazahk", href: "https://github.com/dzikrifazahk" },
  { type: "web", title: "Website", text: "dzikrifaza.my.id", href: "https://dzikrifaza.my.id" },
];
