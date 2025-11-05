export const seedUsers = [
  {
    email: 'john.doe@example.com',
    name: 'John Doe',
    password: 'hashedPassword123',
    role: 'user',
    carbonSaved: 1250.5,
    points: 3500,
    level: 5,
    badges: ['early_adopter', 'tree_planter', 'energy_saver'],
    joinedAt: new Date('2024-01-15')
  },
  {
    email: 'jane.smith@example.com',
    name: 'Jane Smith',
    password: 'hashedPassword456',
    role: 'user',
    carbonSaved: 2100.75,
    points: 5200,
    level: 7,
    badges: ['early_adopter', 'water_warrior', 'recycling_champion'],
    joinedAt: new Date('2024-01-20')
  },
  {
    email: 'admin@climateaction.com',
    name: 'Admin User',
    password: 'hashedAdminPassword',
    role: 'admin',
    carbonSaved: 500.0,
    points: 1000,
    level: 3,
    badges: ['admin'],
    joinedAt: new Date('2024-01-01')
  }
];

export const seedActions = [
  {
    title: 'Use Public Transportation',
    description: 'Take the bus, train, or subway instead of driving alone',
    category: 'transport',
    carbonSaved: 2.5,
    points: 50,
    difficulty: 'easy',
    duration: 30,
    icon: '🚌'
  },
  {
    title: 'Plant a Tree',
    description: 'Plant a tree in your community or backyard',
    category: 'environment',
    carbonSaved: 21.0,
    points: 200,
    difficulty: 'medium',
    duration: 120,
    icon: '🌳'
  },
  {
    title: 'Switch to LED Bulbs',
    description: 'Replace traditional bulbs with energy-efficient LED bulbs',
    category: 'energy',
    carbonSaved: 0.5,
    points: 30,
    difficulty: 'easy',
    duration: 15,
    icon: '💡'
  },
  {
    title: 'Start Composting',
    description: 'Begin composting organic waste at home',
    category: 'waste',
    carbonSaved: 1.2,
    points: 75,
    difficulty: 'medium',
    duration: 60,
    icon: '♻️'
  },
  {
    title: 'Reduce Meat Consumption',
    description: 'Have at least one meat-free day per week',
    category: 'food',
    carbonSaved: 3.5,
    points: 100,
    difficulty: 'easy',
    duration: 1440,
    icon: '🥗'
  },
  {
    title: 'Install Solar Panels',
    description: 'Install solar panels on your roof',
    category: 'energy',
    carbonSaved: 50.0,
    points: 1000,
    difficulty: 'hard',
    duration: 480,
    icon: '☀️'
  },
  {
    title: 'Use Reusable Bags',
    description: 'Bring reusable bags when shopping',
    category: 'waste',
    carbonSaved: 0.3,
    points: 20,
    difficulty: 'easy',
    duration: 5,
    icon: '🛍️'
  },
  {
    title: 'Bike to Work',
    description: 'Cycle to work instead of driving',
    category: 'transport',
    carbonSaved: 4.0,
    points: 120,
    difficulty: 'medium',
    duration: 45,
    icon: '🚴'
  },
  {
    title: 'Reduce Water Usage',
    description: 'Take shorter showers and fix leaky faucets',
    category: 'water',
    carbonSaved: 0.8,
    points: 40,
    difficulty: 'easy',
    duration: 20,
    icon: '💧'
  },
  {
    title: 'Buy Local Produce',
    description: 'Purchase locally grown fruits and vegetables',
    category: 'food',
    carbonSaved: 1.5,
    points: 60,
    difficulty: 'easy',
    duration: 30,
    icon: '🥕'
  }
];

export const seedChallenges = [
  {
    title: '30-Day Zero Waste Challenge',
    description: 'Reduce your waste to zero for 30 consecutive days',
    category: 'waste',
    difficulty: 'hard',
    duration: 30,
    participants: 1250,
    maxParticipants: 5000,
    reward: 5000,
    startDate: new Date('2024-02-01'),
    endDate: new Date('2024-03-01'),
    status: 'active',
    requirements: [
      'Track all waste produced',
      'Compost organic materials',
      'Use reusable containers',
      'Avoid single-use plastics'
    ]
  },
  {
    title: 'Car-Free Week',
    description: 'Go one week without using a personal vehicle',
    category: 'transport',
    difficulty: 'medium',
    duration: 7,
    participants: 3500,
    maxParticipants: 10000,
    reward: 1500,
    startDate: new Date('2024-02-15'),
    endDate: new Date('2024-02-22'),
    status: 'active',
    requirements: [
      'Use public transportation',
      'Walk or bike for short trips',
      'Carpool when necessary',
      'Log all transportation methods'
    ]
  },
  {
    title: 'Plant 100 Trees',
    description: 'Community challenge to plant 100 trees together',
    category: 'environment',
    difficulty: 'medium',
    duration: 14,
    participants: 850,
    maxParticipants: 2000,
    reward: 3000,
    startDate: new Date('2024-03-01'),
    endDate: new Date('2024-03-15'),
    status: 'upcoming',
    requirements: [
      'Participate in planting events',
      'Document tree planting',
      'Care for planted trees',
      'Share progress photos'
    ]
  },
  {
    title: 'Energy Efficiency Month',
    description: 'Reduce your energy consumption by 20% for one month',
    category: 'energy',
    difficulty: 'medium',
    duration: 30,
    participants: 2100,
    maxParticipants: 8000,
    reward: 2500,
    startDate: new Date('2024-02-01'),
    endDate: new Date('2024-03-01'),
    status: 'active',
    requirements: [
      'Monitor energy usage',
      'Implement energy-saving measures',
      'Use smart power strips',
      'Optimize heating/cooling'
    ]
  },
  {
    title: 'Vegan January',
    description: 'Adopt a plant-based diet for the entire month',
    category: 'food',
    difficulty: 'hard',
    duration: 31,
    participants: 5200,
    maxParticipants: 15000,
    reward: 4000,
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-01-31'),
    status: 'completed',
    requirements: [
      'Eliminate all animal products',
      'Track meals and recipes',
      'Share vegan recipes',
      'Calculate carbon savings'
    ]
  }
];

export const seedNFTs = [
  {
    tokenId: 1,
    name: 'Carbon Offset Certificate #1',
    description: 'Certificate for offsetting 100 kg of CO2',
    image: 'ipfs://QmCarbonOffset1',
    carbonOffset: 100,
    mintedAt: new Date('2024-01-15'),
    attributes: [
      { trait_type: 'Offset Amount', value: '100 kg' },
      { trait_type: 'Verification', value: 'Satellite Verified' },
      { trait_type: 'Project Type', value: 'Reforestation' }
    ]
  },
  {
    tokenId: 2,
    name: 'Carbon Offset Certificate #2',
    description: 'Certificate for offsetting 250 kg of CO2',
    image: 'ipfs://QmCarbonOffset2',
    carbonOffset: 250,
    mintedAt: new Date('2024-01-20'),
    attributes: [
      { trait_type: 'Offset Amount', value: '250 kg' },
      { trait_type: 'Verification', value: 'IoT Verified' },
      { trait_type: 'Project Type', value: 'Solar Energy' }
    ]
  },
  {
    tokenId: 3,
    name: 'Carbon Offset Certificate #3',
    description: 'Certificate for offsetting 500 kg of CO2',
    image: 'ipfs://QmCarbonOffset3',
    carbonOffset: 500,
    mintedAt: new Date('2024-01-25'),
    attributes: [
      { trait_type: 'Offset Amount', value: '500 kg' },
      { trait_type: 'Verification', value: 'Third-Party Verified' },
      { trait_type: 'Project Type', value: 'Wind Energy' }
    ]
  }
];

export const seedMarketListings = [
  {
    nftId: 1,
    seller: 'user1',
    price: 0.5,
    currency: 'ETH',
    status: 'active',
    createdAt: new Date('2024-02-01'),
    views: 125,
    favorites: 15
  },
  {
    nftId: 2,
    seller: 'user2',
    price: 1.2,
    currency: 'ETH',
    status: 'active',
    createdAt: new Date('2024-02-03'),
    views: 89,
    favorites: 8
  },
  {
    nftId: 3,
    seller: 'user3',
    price: 2.5,
    currency: 'ETH',
    status: 'sold',
    createdAt: new Date('2024-01-28'),
    completedAt: new Date('2024-02-05'),
    buyer: 'user4',
    views: 234,
    favorites: 32
  }
];

export const seedBadges = [
  {
    id: 'early_adopter',
    name: 'Early Adopter',
    description: 'Joined during the first month',
    icon: '🌟',
    rarity: 'rare',
    requirements: 'Join within first 30 days'
  },
  {
    id: 'tree_planter',
    name: 'Tree Planter',
    description: 'Planted 10 or more trees',
    icon: '🌳',
    rarity: 'common',
    requirements: 'Plant 10 trees'
  },
  {
    id: 'energy_saver',
    name: 'Energy Saver',
    description: 'Reduced energy consumption by 20%',
    icon: '⚡',
    rarity: 'uncommon',
    requirements: 'Reduce energy by 20%'
  },
  {
    id: 'water_warrior',
    name: 'Water Warrior',
    description: 'Saved 1000 liters of water',
    icon: '💧',
    rarity: 'uncommon',
    requirements: 'Save 1000L water'
  },
  {
    id: 'recycling_champion',
    name: 'Recycling Champion',
    description: 'Recycled 100 kg of materials',
    icon: '♻️',
    rarity: 'common',
    requirements: 'Recycle 100kg'
  },
  {
    id: 'carbon_neutral',
    name: 'Carbon Neutral',
    description: 'Offset 1000 kg of CO2',
    icon: '🌍',
    rarity: 'epic',
    requirements: 'Offset 1000kg CO2'
  },
  {
    id: 'community_leader',
    name: 'Community Leader',
    description: 'Helped 50 people take climate action',
    icon: '👥',
    rarity: 'rare',
    requirements: 'Help 50 users'
  },
  {
    id: 'challenge_master',
    name: 'Challenge Master',
    description: 'Completed 10 challenges',
    icon: '🏆',
    rarity: 'epic',
    requirements: 'Complete 10 challenges'
  }
];

export const seedAchievements = [
  {
    id: 'first_action',
    name: 'First Step',
    description: 'Complete your first climate action',
    points: 100,
    icon: '👣',
    category: 'milestone'
  },
  {
    id: 'week_streak',
    name: 'Week Warrior',
    description: 'Complete actions for 7 consecutive days',
    points: 500,
    icon: '🔥',
    category: 'streak'
  },
  {
    id: 'month_streak',
    name: 'Monthly Master',
    description: 'Complete actions for 30 consecutive days',
    points: 2000,
    icon: '📅',
    category: 'streak'
  },
  {
    id: 'hundred_actions',
    name: 'Century Club',
    description: 'Complete 100 climate actions',
    points: 5000,
    icon: '💯',
    category: 'milestone'
  },
  {
    id: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Share 10 actions on social media',
    points: 300,
    icon: '🦋',
    category: 'social'
  },
  {
    id: 'mentor',
    name: 'Mentor',
    description: 'Invite 5 friends to join',
    points: 1000,
    icon: '🎓',
    category: 'community'
  }
];
