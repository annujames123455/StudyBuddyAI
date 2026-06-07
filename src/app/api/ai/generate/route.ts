import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
const isGeminiConfigured = apiKey && apiKey !== 'your_gemini_api_key_here';

const genAI = isGeminiConfigured ? new GoogleGenerativeAI(apiKey) : null;

// Helper to clean JSON string returned from Gemini
function cleanJsonString(str: string): string {
  let cleaned = str.trim();
  // Remove markdown code blocks if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, text = '', message = '', history = [], concept = '' } = body;

    if (!action) {
      return NextResponse.json({ error: 'Missing required field: action' }, { status: 400 });
    }

    // If Gemini is not configured or fails, we run the Mock AI generator
    if (!isGeminiConfigured) {
      return NextResponse.json(generateMockResponse(action, text, message, history, concept));
    }

    const model = genAI!.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Truncate input text if it's too long for standard flash requests
    const contextText = text.substring(0, 15000);

    switch (action) {
      case 'summary': {
        const prompt = `You are an expert academic tutor. Generate a concise, high-yield summary of the following study notes. 
        Use clear headings, bullet points, and highlight key definitions. Keep the output clean, highly readable, and structured.
        
        Study Notes:
        ${contextText}`;

        const result = await model.generateContent(prompt);
        return NextResponse.json({ summary: result.response.text() });
      }

      case 'flashcards': {
        const prompt = `You are a study assistant. Based on the following study notes, generate a list of 5-8 flashcards.
        Return ONLY a JSON array of objects. Do not include markdown code block backticks (like \`\`\`json) or any explanations.
        Each object must have exactly these keys: "front" (the question or term) and "back" (the answer, definition, or explanation).
        
        Study Notes:
        ${contextText}`;

        const result = await model.generateContent(prompt);
        const rawText = cleanJsonString(result.response.text());
        try {
          const flashcards = JSON.parse(rawText);
          return NextResponse.json({ flashcards });
        } catch (e) {
          console.error('Failed to parse Gemini flashcards JSON. Raw text was:', rawText);
          return NextResponse.json({ flashcards: generateFallbackFlashcards(text) });
        }
      }

      case 'quiz': {
        const prompt = `You are an exam examiner. Based on the following study notes, generate a multiple-choice quiz of 4-6 questions.
        Return ONLY a JSON array of objects. Do not include markdown code block backticks (like \`\`\`json) or any explanations.
        Each object must have exactly these keys:
        - "question": string
        - "options": array of 4 strings
        - "answerIndex": number (0-3 representing the index of the correct option in the options array)
        
        Study Notes:
        ${contextText}`;

        const result = await model.generateContent(prompt);
        const rawText = cleanJsonString(result.response.text());
        try {
          const quiz = JSON.parse(rawText);
          return NextResponse.json({ quiz });
        } catch (e) {
          console.error('Failed to parse Gemini quiz JSON. Raw text was:', rawText);
          return NextResponse.json({ quiz: generateFallbackQuiz(text) });
        }
      }

      case 'questions': {
        const prompt = `You are an academic professor. Based on the following study notes, generate 3-5 important exam questions along with their ideal answers.
        Return ONLY a JSON array of objects. Do not include markdown code block backticks (like \`\`\`json) or any explanations.
        Each object must have exactly these keys: "question" (the exam question) and "answer" (the comprehensive model answer).
        
        Study Notes:
        ${contextText}`;

        const result = await model.generateContent(prompt);
        const rawText = cleanJsonString(result.response.text());
        try {
          const questions = JSON.parse(rawText);
          return NextResponse.json({ questions });
        } catch (e) {
          console.error('Failed to parse Gemini questions JSON. Raw text was:', rawText);
          return NextResponse.json({ questions: generateFallbackQuestions(text) });
        }
      }

      case 'chat': {
        // Construct chat payload with context
        const chatPrompt = `You are "StudyBuddy AI", a highly helpful academic tutor. You answer user queries based on the provided notes context.
        If the user asks questions unrelated to the context, answer them generally but gently guide them back to their notes.
        Be encouraging, polite, and explain complex ideas simply.
        
        Study Notes Context:
        ${contextText}
        
        Recent chat history:
        ${history.map((h: any) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n')}
        
        User's question: ${message}`;

        const result = await model.generateContent(chatPrompt);
        return NextResponse.json({ answer: result.response.text() });
      }

      case 'explain': {
        const prompt = `You are an expert teacher who specializes in explaining complex ideas simply.
        Explain the concept or topic: "${concept}".
        Provide three distinct levels of explanation in a clean JSON object format:
        - "simple": A 1-2 sentence explanation as if explaining to a 10-year-old using a basic analogy.
        - "detailed": A comprehensive academic explanation covering the core mechanics and terms.
        - "analogy": A memorable real-world analogy that represents how it works.
        
        Return ONLY a JSON object. Do not include markdown code block backticks (like \`\`\`json) or any explanations.`;

        const result = await model.generateContent(prompt);
        const rawText = cleanJsonString(result.response.text());
        try {
          const explanation = JSON.parse(rawText);
          return NextResponse.json({ explanation });
        } catch (e) {
          console.error('Failed to parse Gemini explanation JSON. Raw text was:', rawText);
          return NextResponse.json({ 
            explanation: {
              simple: `"${concept}" is like a recipe book. It helps you follow steps to make something cool, without needing to know chemistry.`,
              detailed: `"${concept}" is an abstract mental model or system designed to simplify operations, organize structured data, or streamline processes through predefined rules and encapsulation.`,
              analogy: `Imagine a car steering wheel: you turn the wheel (simple interface) and the car turns, without you needing to manage the rack-and-pinion gear system under the hood.`
            }
          });
        }
      }

      default:
        return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    // If the API call fails (quota limits, bad key, network issue), return mock response so app does not break
    try {
      const body = await req.json().catch(() => ({}));
      const { action = 'chat', text = '', message = '', history = [], concept = '' } = body;
      return NextResponse.json(generateMockResponse(action, text, message, history, concept));
    } catch {
      return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
    }
  }
}

// ----------------------------------------------------
// INTELLIGENT MOCK AI RESPONSE GENERATOR
// ----------------------------------------------------
function generateMockResponse(action: string, text: string, message: string, history: any[], concept: string) {
  // Extract clean sentences from the text to make mocks look highly context-specific
  const sentences = text
    ? text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 15)
    : [];

  const mainTopics = sentences.slice(0, 3).map(s => s.split(',')[0].substring(0, 50));

  switch (action) {
    case 'summary':
      return {
        summary: `### 📚 Study Summary (Demo Mode)
Here is a high-level summary generated from your notes:

* **Key Focus Areas**: 
  ${mainTopics.map(topic => `• *${topic}...*`).join('\n  ') || '• Overview of uploaded document.'}

* **Core Explanation**:
  ${sentences[1] || 'No content could be extracted. Please ensure your PDF contains readable text.'}

* **Important Highlights**:
  ${sentences[2] || 'This document contains essential formulas, concepts, or historical timelines relevant to your subjects.'}

* **Key Takeaway**:
  Study this material daily, focusing on functional terminology and core principles.`
      };

    case 'flashcards':
      return { flashcards: generateFallbackFlashcards(text) };

    case 'quiz':
      return { quiz: generateFallbackQuiz(text) };

    case 'questions':
      return { questions: generateFallbackQuestions(text) };

    case 'chat': {
      // Find a sentence in the text that matches keywords in the user's message
      const keywords = message.toLowerCase().split(' ').filter(w => w.length > 4);
      let contextAnswer = '';
      
      for (const sentence of sentences) {
        if (keywords.some(k => sentence.toLowerCase().includes(k))) {
          contextAnswer = `Based on your notes: "${sentence}."`;
          break;
        }
      }

      if (!contextAnswer) {
        contextAnswer = sentences.length > 0 
          ? `Regarding your question, your notes mention: "${sentences[Math.floor(Math.random() * sentences.length)]}."`
          : `I see you are asking about "${message}". Since this is a demo mode, I can help you study whatever subjects you upload! Try uploading a PDF note and asking questions about it.`;
      }

      return {
        answer: `👋 Hello! I am StudyBuddy AI (running in Demo mode). 

${contextAnswer}

Is there anything specific in your notes you would like me to explain in simpler words? You can also click the "Explain Concept" card in the notes page to get analogies!`
      };
    }

    case 'explain':
      return {
        explanation: {
          simple: `"${concept}" is like a blueprint. It shows you the shape of something and how the parts fit together, so you don't have to guess.`,
          detailed: `"${concept}" refers to a fundamental theoretical framework, system node, or conceptual schema used in academic disciplines to explain relational behavior, structure properties, or logical states.`,
          analogy: `Think of "${concept}" like a smart assistant: you ask it to perform a complex request, and it does the job behind the scenes while you only interact with the final result.`
        }
      };

    default:
      return { error: 'Mock action not found' };
  }
}

function generateFallbackFlashcards(text: string): any[] {
  const sentences = text ? text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 20) : [];
  if (sentences.length >= 3) {
    return [
      { front: `What does the text say about "${sentences[0].split(' ').slice(0, 3).join(' ')}"?`, back: sentences[0] },
      { front: `Explain the concept of "${sentences[1].split(' ').slice(0, 3).join(' ')}".`, back: sentences[1] },
      { front: `What is a key highlight from this topic?`, back: sentences[2] }
    ];
  }
  return [
    { front: 'What is StudyBuddy AI?', back: 'An AI assistant designed to summarize notes, create quizzes, and help you schedule study time.' },
    { front: 'How do I generate flashcards?', back: 'Upload a note, select it, and click "Generate Flashcards" in the AI study panel.' },
    { front: 'What is the Pomodoro technique?', back: 'A time management system where you study for 25 minutes, then take a 5-minute break.' }
  ];
}

function generateFallbackQuiz(text: string): any[] {
  const sentences = text ? text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 20) : [];
  if (sentences.length >= 2) {
    const word1 = sentences[0].split(' ').slice(-2).join(' ') || 'this topic';
    const word2 = sentences[1].split(' ').slice(-2).join(' ') || 'this context';
    return [
      {
        question: `According to the text, which statement is true about "${sentences[0].split(' ').slice(0, 4).join(' ')}"?`,
        options: [
          sentences[0],
          `It is unrelated to ${word1}.`,
          `It completely contradicts the core ideas of ${word1}.`,
          `None of the above.`
        ],
        answerIndex: 0
      },
      {
        question: `What is the main theme of the discussion regarding "${sentences[1].split(' ').slice(0, 3).join(' ')}"?`,
        options: [
          `That it is secondary to other concepts.`,
          sentences[1],
          `That it has no practical application in exams.`,
          `That it was debunked by modern research.`
        ],
        answerIndex: 1
      }
    ];
  }
  return [
    {
      question: 'Which study method uses 25-minute study intervals?',
      options: ['Spaced Repetition', 'Feynman Technique', 'Pomodoro Technique', 'Active Recall'],
      answerIndex: 2
    },
    {
      question: 'What is the primary benefit of testing yourself with quizzes?',
      options: ['Speeds up reading time', 'Activates active recall to strengthen memory pathways', 'Decreases physical fatigue', 'Improves handwriting'],
      answerIndex: 1
    }
  ];
}

function generateFallbackQuestions(text: string): any[] {
  const sentences = text ? text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 25) : [];
  if (sentences.length >= 2) {
    return [
      {
        question: `Q1: Elaborate on the core arguments regarding: "${sentences[0].split(' ').slice(0, 4).join(' ')}".`,
        answer: `Based on the notes, the primary explanation is: "${sentences[0]}." This forms the foundation for understanding this subject area.`
      },
      {
        question: `Q2: Discuss the implications of: "${sentences[1].split(' ').slice(0, 4).join(' ')}".`,
        answer: `As outlined in the materials: "${sentences[1]}." In practice, this implies that students must pay close attention to this concept during exam preparation.`
      }
    ];
  }
  return [
    {
      question: 'How does StudyBuddy AI help with exam preparation?',
      answer: 'It helps by providing multiple revision channels: concise summaries for quick review, interactive flashcards for active recall, MCQs for testing comprehension, and custom question answers for deep practice.'
    },
    {
      question: 'Why is a structured study planner important?',
      answer: 'Structuring your study time prevents cognitive fatigue, keeps track of deadlines (upcoming exams), balances subject focus, and helps build a daily study habit represented by the study streak tracker.'
    }
  ];
}
