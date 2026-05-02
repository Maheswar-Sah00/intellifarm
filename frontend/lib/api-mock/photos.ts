import type { MLResult } from '@/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function uploadPhoto(
  farmId: string,
  file: File
): Promise<MLResult> {
  await delay(2000); // Simulate ML processing time
  
  // Create a mock result based on file
  const mockResults = [
    {
      label: 'Early Blight',
      confidence: 78,
      boundingBoxes: [
        { x: 100, y: 150, width: 80, height: 100, label: 'Early Blight' },
      ],
      suggestedActions: [
        'Inspect affected area manually',
        'Consider organic pesticide if confirmed',
        'Take sample for expert review',
      ],
    },
    {
      label: 'Healthy',
      confidence: 92,
      boundingBoxes: [],
      suggestedActions: ['Continue monitoring'],
    },
    {
      label: 'Water Stress',
      confidence: 65,
      boundingBoxes: [],
      suggestedActions: ['Check irrigation system', 'Monitor soil moisture'],
    },
  ];
  
  const result = mockResults[Math.floor(Math.random() * mockResults.length)];
  
  // Create object URL for the uploaded file
  const imageUrl = URL.createObjectURL(file);
  
  return {
    id: Date.now().toString(),
    farmId,
    imageUrl,
    ...result,
    timestamp: new Date().toISOString(),
  };
}

