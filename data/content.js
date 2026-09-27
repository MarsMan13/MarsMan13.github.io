window.SITE_CONTENT = {
  profile: {
    name: "Geon Choi",
    role: "AI Systems Researcher",
    affiliation: "Ph.D. Student, AIDAS Lab, Seoul National University",
    email: "cds06126@snu.ac.kr",
    statement: "I study how intelligent systems can become more efficient, adaptive, and reliable by understanding—and exploiting—the structure within them.",
    question: "How can we build intelligent systems that are efficient, adaptive, and reliable?",
    links: {
      github: "https://github.com/MarsMan13",
      scholar: "https://scholar.google.com/citations?user=r9V4MNkAAAAJ",
      orcid: "https://orcid.org/0009-0000-3094-3083"
    }
  },
  projects: [
    {
      id: "chat",
      number: "01",
      title: "CHAT",
      fullTitle: "Constraint-Aware HNSW Auto-Tuning",
      period: "2025—2026",
      role: "First Author",
      venue: "ACM SIGMOD 2027",
      areas: ["Vector Databases", "ANN Search", "System Optimization"],
      summary: "A structure-aware tuning framework for efficiently finding high-performance HNSW configurations under performance, resource, and tuning-budget constraints.",
      approach: "CHAT treats HNSW tuning as a structured systems problem rather than generic black-box optimization. It analyzes monotonic, dominant-unimodal, and separable relationships between parameters and objectives, then uses those properties to prune resource-infeasible configurations before full evaluation.",
      contribution: "Problem formulation, configuration-space analysis, algorithm and system design, experimental evaluation, and paper writing.",
      result: "Across five datasets and HNSW-based vector-search engines, the paper reports higher-quality configurations with substantially fewer evaluations than the tested baselines.",
      image: "./assets/chat-concept.png",
      imageAlt: "Abstract silver configuration landscape intersected by a red constraint plane",
      metrics: [
        { value: "45%", label: "higher throughput" },
        { value: "11%", label: "higher recall" },
        { value: "44×", label: "faster convergence" }
      ],
      links: {
        project: "https://aidaslab.github.io/CHAT/",
        paper: "https://arxiv.org/abs/2607.04630",
        repository: "https://github.com/AIDASLab/CHAT",
        venue: "https://2027.sigmodconf.hosting.acm.org/sigmod_papers.shtml"
      }
    },
    {
      id: "dynin",
      number: "02",
      title: "DYNIN—ROBOTICS",
      fullTitle: "Omnimodal Unified Diffusion Vision-Language-Action Model",
      period: "2026",
      role: "Evaluation",
      venue: "NeurIPS 2026",
      areas: ["Embodied AI", "VLA Models", "Multimodal Learning"],
      summary: "An omnimodal Vision-Language-Action model that unifies multiple robotic capabilities through a shared diffusion-based trajectory model.",
      approach: "Language, visual observations, future states, goals, and robot actions are represented in one trajectory space. A shared masked-diffusion backbone changes what it observes and predicts to support policy generation, world modeling, goal-state prediction, and task understanding.",
      contribution: "Robot-policy evaluation, benchmark evaluation, and experimental analysis.",
      result: "The paper reports evaluation in simulated benchmarks and on a Franka Research 3 robot, with a 78.4% average success rate across four reported real-world manipulation conditions.",
      image: "./assets/dynin-concept.png",
      imageAlt: "Abstract silver trajectory ribbon resolving through masked segments",
      metrics: [
        { value: "78.4%", label: "real-world success" },
        { value: "29.2×", label: "decoding acceleration" }
      ],
      links: {
        project: "https://dynin.ai/robotics/",
        paper: "https://arxiv.org/abs/2609.13053",
        repository: "https://github.com/AIDASLab/Dynin-Robotics"
      }
    }
  ],
  analytics: {
    provider: "",
    siteId: ""
  }
};
