import type { MLResult } from '@/types';

// Mock ML service - replace with actual ML model integration
export async function analyzeImage(imageUrl: string): Promise<Omit<MLResult, 'id' | 'farmId' | 'timestamp'>> {
  // Simulate ML processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Extract filename from URL to detect image type
  const filename = imageUrl.toLowerCase();
  const isLeafPhoto = filename.includes('leaf') || filename.includes('plant') || filename.includes('crop');
  
  // Mock results for demonstration purposes
  // For leaf photos, provide disease/pest detection results
  // For other photos, provide general crop health analysis
  
  if (isLeafPhoto) {
    // Leaf photo mock responses - various disease and pest scenarios
    const leafMockResults = [
      {
        label: 'Early Blight Detected',
        confidence: 87,
        boundingBoxes: [
          { x: 120, y: 180, width: 95, height: 110, label: 'Early Blight Lesion' },
          { x: 250, y: 200, width: 75, height: 90, label: 'Early Blight Lesion' },
        ],
        suggestedActions: [
          'Early Blight detected on multiple leaves. Immediate action required.',
          'Apply copper-based fungicide within 24-48 hours',
          'Remove and destroy severely affected leaves to prevent spread',
          'Improve air circulation by pruning lower branches',
          'Avoid overhead watering to reduce leaf wetness',
          'Monitor other plants in the area for early signs',
        ],
      },
      {
        label: 'Powdery Mildew Infection',
        confidence: 82,
        boundingBoxes: [
          { x: 150, y: 160, width: 120, height: 140, label: 'Powdery Mildew' },
        ],
        suggestedActions: [
          'Powdery Mildew detected. Fungal infection spreading.',
          'Apply sulfur-based fungicide or neem oil treatment',
          'Increase spacing between plants for better air flow',
          'Water at base of plants, avoid wetting leaves',
          'Remove infected leaves if less than 30% affected',
          'Consider resistant varieties for next planting season',
        ],
      },
      {
        label: 'Aphid Infestation',
        confidence: 91,
        boundingBoxes: [
          { x: 180, y: 140, width: 60, height: 80, label: 'Aphid Colony' },
          { x: 300, y: 170, width: 50, height: 70, label: 'Aphid Colony' },
        ],
        suggestedActions: [
          'Aphid infestation detected. Pests visible on leaves.',
          'Apply insecticidal soap or neem oil spray',
          'Introduce beneficial insects like ladybugs if available',
          'Use strong water spray to dislodge aphids',
          'Apply organic pesticide if infestation is severe',
          'Monitor daily and re-treat if necessary',
        ],
      },
      {
        label: 'Leaf Spot Disease',
        confidence: 79,
        boundingBoxes: [
          { x: 200, y: 150, width: 85, height: 100, label: 'Leaf Spot' },
          { x: 320, y: 190, width: 70, height: 85, label: 'Leaf Spot' },
        ],
        suggestedActions: [
          'Leaf Spot disease identified. Bacterial/fungal infection.',
          'Remove and dispose of affected leaves immediately',
          'Apply appropriate fungicide based on disease type',
          'Avoid overhead irrigation to prevent water splash',
          'Improve plant spacing for better ventilation',
          'Apply preventive treatment to healthy leaves',
        ],
      },
      {
        label: 'Healthy Leaf - No Issues Detected',
        confidence: 94,
        boundingBoxes: [],
        suggestedActions: [
          'Leaf appears healthy with no visible diseases or pests',
          'Continue current care practices',
          'Monitor regularly for early signs of issues',
          'Maintain proper watering and nutrition schedule',
        ],
      },
      {
        label: 'Nutrient Deficiency - Iron Chlorosis',
        confidence: 76,
        boundingBoxes: [
          { x: 100, y: 120, width: 200, height: 180, label: 'Yellowing Area' },
        ],
        suggestedActions: [
          'Iron deficiency detected. Leaves showing yellowing (chlorosis).',
          'Apply iron chelate fertilizer to soil',
          'Check soil pH - iron availability decreases above pH 7',
          'Consider foliar iron application for quick correction',
          'Improve soil drainage if waterlogged conditions exist',
          'Test soil to confirm nutrient levels',
        ],
      },
      {
        label: 'Rust Disease',
        confidence: 85,
        boundingBoxes: [
          { x: 160, y: 200, width: 90, height: 105, label: 'Rust Pustules' },
        ],
        suggestedActions: [
          'Rust disease detected. Orange/brown pustules visible.',
          'Remove and destroy infected leaves immediately',
          'Apply fungicide containing propiconazole or tebuconazole',
          'Avoid overhead watering to reduce humidity',
          'Improve air circulation around plants',
          'Apply preventive fungicide to protect healthy leaves',
        ],
      },
    ];
    
    // Return a random leaf disease result for demo
    const result = leafMockResults[Math.floor(Math.random() * leafMockResults.length)];
    return {
      imageUrl,
      ...result,
    };
  } else {
    // Other photo types - general crop health analysis
    const generalMockResults = [
      {
        label: 'Crop Health: Good',
        confidence: 88,
        boundingBoxes: [],
        suggestedActions: [
          'Crop appears healthy with good growth patterns',
          'Continue current farming practices',
          'Monitor soil moisture and nutrient levels',
          'Schedule regular inspections',
        ],
      },
      {
        label: 'Water Stress Detected',
        confidence: 72,
        boundingBoxes: [
          { x: 50, y: 100, width: 300, height: 250, label: 'Wilting Area' },
        ],
        suggestedActions: [
          'Signs of water stress detected. Plants showing wilting.',
          'Increase irrigation frequency immediately',
          'Check irrigation system for proper coverage',
          'Monitor soil moisture levels regularly',
          'Consider mulching to retain soil moisture',
          'Adjust watering schedule based on weather conditions',
        ],
      },
      {
        label: 'Weed Infestation',
        confidence: 81,
        boundingBoxes: [
          { x: 80, y: 150, width: 100, height: 120, label: 'Weed Cluster' },
          { x: 250, y: 180, width: 90, height: 110, label: 'Weed Cluster' },
        ],
        suggestedActions: [
          'Weed infestation detected in crop area.',
          'Remove weeds manually or use appropriate herbicide',
          'Apply mulch to prevent weed growth',
          'Consider crop rotation to reduce weed pressure',
          'Monitor and remove weeds before they seed',
        ],
      },
      {
        label: 'Crop Growth: Normal',
        confidence: 90,
        boundingBoxes: [],
        suggestedActions: [
          'Crop growth appears normal and on track',
          'Continue regular monitoring',
          'Maintain optimal irrigation and fertilization',
          'Watch for any signs of stress or disease',
        ],
      },
      {
        label: 'Possible Pest Activity',
        confidence: 68,
        boundingBoxes: [
          { x: 150, y: 200, width: 80, height: 95, label: 'Damage Area' },
        ],
        suggestedActions: [
          'Possible pest damage detected. Further inspection recommended.',
          'Examine plants closely for pest presence',
          'Set up pest traps to identify pest type',
          'Apply appropriate pest control if confirmed',
          'Monitor for increased pest activity',
        ],
      },
    ];
    
    // Return a random general result for demo
    const result = generalMockResults[Math.floor(Math.random() * generalMockResults.length)];
    return {
      imageUrl,
      ...result,
    };
  }
}
