const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'portal.db');
const db = new Database(DB_PATH);

const COURSES = {
  'ASE': { // Aerospace Engineering
    1: { // Year 1
      1: [ // Semester 1
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23CM01', name: 'Basic Civil and Mechanical Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' }
      ],
      2: [ // Semester 2
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23FE06', name: 'Engineering Chemistry' },
        { code: '23EE01', name: 'Basic Electrical & Electronics Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' }
      ]
    },
    2: { // Year 2
      3: [ // Semester 3
        { code: '23FE09', name: 'Numerical Methods and Transform Techniques' },
        { code: '23HS01', name: 'UHV - 2 Understanding Harmony and Ethical Human Conduct' },
        { code: '23AE01', name: 'Introduction to Aerospace Engineering' },
        { code: '23AE02', name: 'Engineering Fluid Mechanics' }
      ],
      4: [ // Semester 4
        { code: '23HS03', name: 'Industrial Management' },
        { code: '23FE13', name: 'Complex variables, Probability and Statistics' },
        { code: '23AE04', name: 'Materials and Manufacturing Technology' },
        { code: '23AE05', name: 'Solid Mechanics' },
        { code: '23AE06', name: 'Aerodynamics' }
      ]
    },
    3: { // Year 3
      5: [ // Semester 5
        { code: '23AE07', name: 'Aerospace Vehicle Structures' },
        { code: '23AE08', name: 'Gas Dynamics' },
        { code: '23AE09', name: 'Aircraft Systems and Instruments' },
        { code: '23AE10', name: 'Industrial Aerodynamics' },
        { code: '23AE11', name: 'Finite Element Analysis' },
        { code: '23AE12', name: 'UAV Systems Design' },
        { code: '23AE13', name: 'Computer Aided Design and Manufacturing' }
      ],
      6: [ // Semester 6
        { code: '23AE14', name: 'Aircraft Structures and Vibrations' },
        { code: '23AE15', name: 'Air Breathing Propulsion' },
        { code: '23AE16', name: 'Flight Dynamics' },
        { code: '23AE17', name: 'Computational Fluid Dynamics and Heat Transfer' },
        { code: '23AE18', name: 'Air Traffic Services and Aerodrome Design' },
        { code: '23AE19', name: 'Non-Destructive Testing' },
        { code: '23AE20', name: 'Flight Vehicle Design' },
        { code: '23AE21', name: 'Helicopter Aerodynamics' },
        { code: '23AE22', name: 'Experimental Stress Analysis' },
        { code: '23AE23', name: 'Instrumentation Measurements and Experiments in Fluids' },
        { code: '23AE24', name: 'Introduction to Smart Structures' }
      ]
    },
    4: { // Year 4
      7: [ // Semester 7
        { code: 'ASE-PE-III', name: 'Mechanics of Composites (Program Elective-III)' },
        { code: 'ASE-PE-IV', name: 'Space Vehicle Propulsion (Program Elective-IV)' },
        { code: 'ASE-PE-V', name: 'Space Mechanics (Program Elective-V)' },
        { code: 'ASE-OE-III', name: 'Systems and Signal Processing (Open Elective-III)' },
        { code: 'ASE-OE-IV', name: 'Linear Control Systems (Open Elective-IV)' },
        { code: 'ASE-MGT', name: 'Management Science for Engineers' },
        { code: 'ASE-SAC-II', name: 'Fluid Flow Analysis using ANSYS Fluent (Skill Advance Course- II)' },
        { code: 'ASE-AI', name: 'Artificial Intelligence and Data Science' }
      ]
    }
  },

  'CIV': { // Civil Engineering
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23CM01', name: 'Basic Civil and Mechanical Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' }
      ],
      2: [
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23FE06', name: 'Engineering Chemistry' },
        { code: '23EE01', name: 'Basic Electrical & Electronics Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23ME02', name: 'Engineering Mechanics' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE08', name: 'Numerical Techniques And Statistical Methods' },
        { code: '23HS01', name: 'UHV 2 – understanding harmony and Ethical human conduct' },
        { code: '23CE01', name: 'Surveying' },
        { code: '23CE02', name: 'Strength of Materials' },
        { code: '23CE03', name: 'Fluid Mechanics' }
      ],
      4: [
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' },
        { code: '23CE04', name: 'Engineering Geology' },
        { code: '23CE05', name: 'Concrete Technology' },
        { code: '23CE06', name: 'Structural Analysis' },
        { code: '23CE07', name: 'Hydraulics & Hydraulic Machinery' }
      ]
    },
    3: {
      5: [
        { code: '23CE08', name: 'Design and Drawing of Reinforced Concrete Structures' },
        { code: '23CE09', name: 'Engineering Hydrology' },
        { code: '23CE10', name: 'Geotechnical Engineering -I' },
        { code: '23CE11', name: 'Advanced structural analysis (Program Elective – I)' },
        { code: '23CE12', name: 'Architecture and town planning (Program Elective – I)' },
        { code: '23CE13', name: 'Construction Technology and Management (Program Elective – I)' },
        { code: '23CE14', name: 'Safety Engineering (Program Elective – I)' }
      ],
      6: [
        { code: '23CE15', name: 'Design and Drawing of Steel Structures' },
        { code: '23CE16', name: 'Highway Engineering' },
        { code: '23CE17', name: 'Environmental Engineering' },
        { code: '23CE18', name: 'Ground Improvement Techniques (Program Elective – II)' },
        { code: '23CE19', name: 'Low-Cost and Eco-Friendly Building Techniques (Program Elective – II)' },
        { code: '23CE20', name: 'Repair and Rehabilitation of Structures (Program Elective – II)' },
        { code: '23CE21', name: 'Valuation and Quantity Survey (Program Elective – II)' }
      ]
    },
    4: {
      7: [
        { code: '20c824', name: 'Pre-Stressed Concrete (P.E-III)' },
        { code: '20c829', name: 'Green Building (P.E-IV)' },
        { code: '20cE30', name: 'Repair and Rehabilitation of Structures (P.E-V)' },
        { code: '20EE83', name: 'Utilization of Electrical Energy (Q.E-III)' },
        { code: '20ME84', name: 'Elements of Automobile Engineering (Q.E-IV)' },
        { code: '20HS02', name: 'Management Science for Engineers' },
        { code: '20CES3', name: 'IOT Applications in Civil Engineering (Skill Enhancement Course-III)' }
      ]
    }
  },

  'CSE': { // Computer Science and Engineering
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE02', name: 'Chemistry' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23CM01', name: 'Basic Civil and Mechanical Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS01', name: 'UHV 2- understanding harmony and ethical human conduct' }
      ],
      2: [
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23EE01', name: 'Basic Electrical and Electronics Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' },
        { code: '23CS02', name: 'Data Structures' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE11', name: 'Discrete Mathematics & Graph Theory' },
        { code: '23HS01', name: 'UHV 2- understanding harmony and ethical human conduct' },
        { code: '23IT01', name: 'Digital Logic & Computer Organization' },
        { code: '23CS04', name: 'Advanced data structures & Algorithm Analysis' },
        { code: '23CS05', name: 'Object Oriented Programming through Java' }
      ],
      4: [
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' },
        { code: '23FE10', name: 'Probability & Statistics' },
        { code: '23CS06', name: 'Operating Systems' },
        { code: '23CS03', name: 'Database Management Systems' },
        { code: '23IT02', name: 'Software Engineering' },
        { code: '23MC01', name: 'Environmental Science' }
      ]
    },
    3: {
      5: [
        { code: '23AD04', name: 'Data Warehousing and Data Mining' },
        { code: '23CS07', name: 'Computer Networks' },
        { code: '23CS08', name: 'Formal Languages and Automata Theory' },
        { code: '23IT03', name: 'Object Oriented Analysis and Design (Program Elective-I)' },
        { code: '23AD02', name: 'Artificial Intelligence (Program Elective-I)' },
        { code: '23CS09', name: 'Distributed Operating System (Program Elective-I)' },
        { code: '23CS10', name: 'Quantum Computing (Program Elective-I)' }
      ],
      6: [
        { code: '23CS15', name: 'Compiler Design' },
        { code: '23CS11', name: 'Cloud Computing' },
        { code: '23CS13', name: 'Cryptography & Network Security' },
        { code: '23IT06', name: 'Software Testing Methodologies (Program Elective-II)' },
        { code: '23AM01', name: 'Machine Learning (Program Elective-II)' },
        { code: '23AM04', name: 'Internet of Things (Program Elective-II)' },
        { code: '23IT09', name: 'Augmented Reality & Virtual Reality (Program Elective-II)' },
        { code: '23IT07', name: 'Software Project Management (Program Elective-III)' },
        { code: '23AM05', name: 'Natural Language Processing (Program Elective-III)' },
        { code: '23AD09', name: 'Bigdata Analytics (Program Elective-III)' },
        { code: '23CS14', name: 'Mobile Adhoc Networks (Program Elective-III)' }
      ]
    }
  },

  'CSE-AIML': { // CSE - Artificial Intelligence and Machine Learning
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE02', name: 'Chemistry' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23CM01', name: 'Basic Civil and Mechanical Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS01', name: 'UHV 2 - Understanding Harmony and Ethical Human Conduct' }
      ],
      2: [
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23EE01', name: 'Basic Electrical & Electronics Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' },
        { code: '23CS02', name: 'Data Structures' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE11', name: 'Discrete Mathematics & Graph Theory' },
        { code: '23HS01', name: 'UHV 2 - Understanding Harmony and Ethical Human Conduct' },
        { code: '23AD02', name: 'Artificial Intelligence' },
        { code: '23CS04', name: 'Advanced Data Structures & Algorithm Analysis' }
      ],
      4: [
        { code: '23ME09', name: 'Optimization Techniques' },
        { code: '23FE10', name: 'Probability & Statistics' },
        { code: '23AM01', name: 'Machine Learning' },
        { code: '23CS03', name: 'Database Management Systems' },
        { code: '23IT01', name: 'Digital Logic & Computer Organization' }
      ]
    },
    3: {
      5: [
        { code: '23AM02', name: 'Information Retrieval Systems' },
        { code: '23CS07', name: 'Computer Networks' },
        { code: '23CS06', name: 'Operating Systems' },
        { code: '23IT02', name: 'Software Engineering (Program Elective-I)' },
        { code: '23CS11', name: 'Cloud Computing (Program Elective-I)' },
        { code: '23AM04', name: 'Internet of Things (Program Elective-I)' },
        { code: '23CS12', name: 'Automata Theory & Compiler Design (Program Elective-I)' }
      ],
      6: [
        { code: '23AM05', name: 'Natural Language Processing' },
        { code: '23AM06', name: 'Deep Learning' },
        { code: '23AD05', name: 'Data Visualization' },
        { code: '23IT06', name: 'Software Testing Methodology (Program Elective-II)' },
        { code: '23CS13', name: 'Cryptography & Network Security (Program Elective-II)' },
        { code: '23IT08', name: 'DevOps (Program Elective-II)' },
        { code: '23AM08', name: 'Recommender Systems (Program Elective-II)' },
        { code: '23IT07', name: 'Software Project Management (Program Elective-III)' },
        { code: '23CS14', name: 'Mobile Adhoc & Sensor Networks (Program Elective-III)' },
        { code: '23AM07', name: 'Computer Vision (Program Elective-III)' },
        { code: '23AD08', name: 'NoSQL Databases (Program Elective-III)' }
      ]
    }
  },

  'EEE': { // Electrical & Electronics Engineering
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23EE01', name: 'Basic Electrical and Electronics Engineering' },
        { code: '23HS01', name: 'UHV 2–Understanding Harmony and Ethical Human Conduct' }
      ],
      2: [
        { code: '23FE02', name: 'Chemistry' },
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23CM01', name: 'Basic Civil & Mechanical Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS02', name: 'Managerial Economics & Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE07', name: 'Complex Variables & Numerical Methods' },
        { code: '23HS01', name: 'UHV 2–Understanding Harmony and Ethical Human Conduct' },
        { code: '23EE03', name: 'Electro Magnetic Field Theory' },
        { code: '23EE04', name: 'Electrical Circuit Analysis-II' }
      ],
      4: [
        { code: '23HS02', name: 'Managerial Economics & Financial Analysis' },
        { code: '23EE06', name: 'Analog Circuits' },
        { code: '23EE07', name: 'Power Systems-I' },
        { code: '23EE08', name: 'Induction and Synchronous Machines' },
        { code: '23EE09', name: 'Control Systems' }
      ]
    },
    3: {
      5: [
        { code: '23EE10', name: 'Power Electronics' },
        { code: '23EE11', name: 'Digital Circuits' },
        { code: '23EE12', name: 'Power Systems-II' },
        { code: '23EE13', name: 'Analysis of Signals and Systems' },
        { code: '23EC26', name: 'Computer Architecture and Organization' },
        { code: '23EC27', name: 'Communication systems' },
        { code: '23EE14', name: 'Classical and Meta Heuristic Optimization Techniques' }
      ],
      6: [
        { code: '23EE15', name: 'Electrical Measurements and Instrumentation' },
        { code: '23EE16', name: 'Basics of Microprocessors and Microcontrollers' },
        { code: '23EE17', name: 'Power System Analysis' },
        { code: '23EE18', name: 'Switchgear and Protection' },
        { code: '23EE19', name: 'Advanced Control Systems' },
        { code: '23EE20', name: 'Renewable and Distributed Energy Technologies' },
        { code: '23EE21', name: 'Intelligent Control Systems' },
        { code: '23EE22', name: 'Electric Drives' }
      ]
    }
  },

  'ECE': { // Electronics & Communication Engineering
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23EE01', name: 'Basic Electrical and Electronics Engineering' },
        { code: '23HS01', name: 'UHV 2 – Understanding Harmony and Ethical Human Conduct' }
      ],
      2: [
        { code: '23FE02', name: 'Chemistry' },
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23CM01', name: 'Basic Civil & Mechanical Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE12', name: 'Probability Theory and Stochastic Process' },
        { code: '23HS01', name: 'UHV 2 – Understanding Harmony and Ethical Human Conduct' },
        { code: '23EC02', name: 'Signals and Systems' },
        { code: '23EC03', name: 'Electronic Devices and Circuits' }
      ],
      4: [
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' },
        { code: '23EE09', name: 'Control Systems' },
        { code: '23EC05', name: 'Electromagnetic Waves and Transmission Lines' },
        { code: '23EC06', name: 'Electronic Circuit Analysis' },
        { code: '23EC07', name: 'Analog Communications' }
      ]
    },
    3: {
      5: [
        { code: '23EC08', name: 'Analog & Digital IC Applications' },
        { code: '23EC09', name: 'Digital Communications' },
        { code: '23EC10', name: 'Antennas and Wave Propagation' },
        { code: '23EC11', name: 'Computer Organization and Architecture (Program Elective – I)' },
        { code: '23EC12', name: 'Digital System Design through HDL (Program Elective – I)' },
        { code: '23EC13', name: 'Electronic Measurements and Instrumentation (Program Elective – I)' },
        { code: '23EC14', name: 'Optical Communications (Program Elective – I)' }
      ],
      6: [
        { code: '23EC15', name: 'VLSI Design' },
        { code: '23EC16', name: 'Microprocessors & Microcontrollers' },
        { code: '23EC17', name: 'Digital Signal Processing' },
        { code: '23EC18', name: 'Analog IC Design (Program Elective – II)' },
        { code: '23EC19', name: 'Satellite Communication (Program Elective – II)' },
        { code: '23EC20', name: 'Smart and Wireless Instrumentation (Program Elective – II)' },
        { code: '23EC21', name: 'Data Communications and Networks (Program Elective – II)' }
      ]
    }
  },

  'IT': { // Information Technology
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE02', name: 'Chemistry' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23CM01', name: 'Basic Civil and Mechanical Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS01', name: 'UHV 2 - Understanding Harmony and Ethical Human Conduct' }
      ],
      2: [
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23EE01', name: 'Basic Electrical and Electronics Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' },
        { code: '23CS02', name: 'Data Structures' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE11', name: 'Discrete Mathematics & Graph Theory' },
        { code: '23HS01', name: 'UHV 2 - Understanding Harmony and Ethical Human Conduct' },
        { code: '23IT01', name: 'Digital Logic & Computer Organization' },
        { code: '23CS04', name: 'Advanced Data Structures & Algorithm Analysis' },
        { code: '23CS05', name: 'Object Oriented Programming through Java' }
      ],
      4: [
        { code: '23ME09', name: 'Optimization Techniques' },
        { code: '23FE10', name: 'Probability & Statistics' },
        { code: '23CS06', name: 'Operating Systems' },
        { code: '23CS03', name: 'Database Management Systems' }
      ]
    },
    3: {
      5: [
        { code: '23IT04', name: 'Advanced Java' },
        { code: '23CS07', name: 'Computer Networks' },
        { code: '23CS12', name: 'Automata Theory & Compiler Design' },
        { code: '23IT03', name: 'Object Oriented Analysis and Design' },
        { code: '23IT05', name: 'Cyber Security' },
        { code: '23AD02', name: 'Artificial Intelligence' },
        { code: '23AD04', name: 'Data Warehousing & Data Mining' }
      ],
      6: [
        { code: '23CS11', name: 'Cloud Computing' },
        { code: '23CS13', name: 'Cryptography & Network Security' },
        { code: '23AM01', name: 'Machine Learning' },
        { code: '23IT06', name: 'Software Testing Methodologies' },
        { code: '23IT09', name: 'Augmented Reality & Virtual Reality' },
        { code: '23IT08', name: 'DevOps' },
        { code: '23IT10', name: 'Generative AI' },
        { code: '23IT07', name: 'Software Project Management' },
        { code: '23CS14', name: 'Mobile Adhoc Networks' },
        { code: '23AM05', name: 'Natural Language Processing' },
        { code: '23CS09', name: 'Distributed Operating System' }
      ]
    }
  },

  'ME': { // Mechanical Engineering
    1: {
      1: [
        { code: '23FE01', name: 'Communicative English' },
        { code: '23FE03', name: 'Linear Algebra & Calculus' },
        { code: '23FE04', name: 'Engineering Physics' },
        { code: '23CM01', name: 'Basic Civil And Mechanical Engineering' },
        { code: '23ME01', name: 'Engineering Graphics' },
        { code: '23HS01', name: 'UHV 2 – understanding harmony and Ethical human conduct' }
      ],
      2: [
        { code: '23FE05', name: 'Differential Equations & Vector Calculus' },
        { code: '23FE06', name: 'Engineering Chemistry' },
        { code: '23EE01', name: 'Basic Electrical & Electronics Engineering' },
        { code: '23CS01', name: 'Introduction to Programming' },
        { code: '23HS02', name: 'Managerial Economics and Financial Analysis' }
      ]
    },
    2: {
      3: [
        { code: '23FE09', name: 'Numerical Methods and Transform Techniques' },
        { code: '23ME03', name: 'Thermodynamics' },
        { code: '23ME04', name: 'Mechanics of Solids' },
        { code: '23ME05', name: 'Material Science and Metallurgy' },
        { code: '23HS01', name: 'UHV 2 – understanding harmony and Ethical human conduct' },
        { code: '23MC01', name: 'Environmental Science' }
      ],
      4: [
        { code: '23FE13', name: 'Complex Variables, Probability and Statistics' },
        { code: '23ME06', name: 'Manufacturing processes' },
        { code: '23ME07', name: 'Fluid Mechanics & Hydraulic Machines' },
        { code: '23ME08', name: 'Theory of Machines' }
      ]
    },
    3: {
      5: [
        { code: '23ME10', name: 'Machine Tools and Metrology' },
        { code: '23ME11', name: 'Thermal Engineering' },
        { code: '23ME12', name: 'Design of Machine Elements' },
        { code: '23ME13', name: 'Design for Manufacturing (Program Elective – I)' },
        { code: '23ME14', name: 'Conventional and Futuristic Vehicle Technology (Program Elective – I)' },
        { code: '23ME15', name: 'Micro Electro Mechanical Systems (Program Elective – I)' },
        { code: '23ME16', name: 'Industrial Robotics (Program Elective – I)' }
      ],
      6: [
        { code: '23ME17', name: 'Heat Transfer' },
        { code: '23ME18', name: 'Artificial Intelligence and Machine Learning' },
        { code: '23ME19', name: 'Finite Element Methods' },
        { code: '23ME20', name: 'Mechanical Vibrations (Program Elective – II)' },
        { code: '23ME21', name: 'Advanced Manufacturing Processes (Program Elective – II)' },
        { code: '23ME22', name: 'Renewable Energy Technologies (Program Elective – II)' },
        { code: '23ME23', name: 'Sensors and Instrumentation (Program Elective – II)' },
        { code: '23ME24', name: 'Energy Storage Technologies (Program Elective – III)' },
        { code: '23ME25', name: 'Industrial Hydraulics and Pneumatics (Program Elective – III)' },
        { code: '23ME26', name: 'Non-Destructive Evaluation (Program Elective – III)' },
        { code: '23ME27', name: 'Refrigeration and Air Conditioning (Program Elective – III)' }
      ]
    }
  }
};

function seedCourses() {
  console.log('🌱 Starting course seeding...\n');

  try {
    // Get all branches
    const branches = db.prepare('SELECT id, code FROM branches').all();
    const branchMap = {};
    branches.forEach(b => branchMap[b.code] = b.id);

    let totalCourses = 0;
    let branchCount = 0;

    // Prepare insert statement
    const insertCourse = db.prepare(
      'INSERT OR IGNORE INTO subjects (name, code, branch_id, year, semester) VALUES (?, ?, ?, ?, ?)'
    );

    // Transaction for batch inserts
    const transaction = db.transaction(() => {
      for (const [branchCode, years] of Object.entries(COURSES)) {
        if (!branchMap[branchCode]) {
          console.log(`  ⚠️  Branch ${branchCode} not found, skipping`);
          continue;
        }

        const branchId = branchMap[branchCode];
        let coursesInBranch = 0;

        for (const [yearStr, semesters] of Object.entries(years)) {
          const year = parseInt(yearStr);

          for (const [semesterStr, courses] of Object.entries(semesters)) {
            const semester = parseInt(semesterStr);

            for (const course of courses) {
              insertCourse.run(course.name, course.code, branchId, year, semester);
              coursesInBranch++;
              totalCourses++;
            }
          }
        }

        console.log(`  ✅ ${branchCode}: ${coursesInBranch} courses added`);
        branchCount++;
      }
    });

    transaction();

    console.log(`\n✅ Course seeding completed!`);
    console.log(`   📚 Total courses added: ${totalCourses}`);
    console.log(`   🏢 Total branches updated: ${branchCount}`);

    // Verify
    const verify = db.prepare('SELECT COUNT(*) as count FROM subjects').get();
    console.log(`   ✔️  Database now contains ${verify.count} total subjects\n`);

  } catch (err) {
    console.error('❌ Error during course seeding:', err.message);
    process.exit(1);
  }

  db.close();
}

seedCourses();
