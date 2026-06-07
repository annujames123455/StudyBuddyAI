import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const pdf = require('pdf-parse');
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Parse the PDF
    const parsedData = await pdf(buffer);
    
    // Clean up extracted text (replace excessive whitespace/newlines)
    const cleanedText = parsedData.text
      .replace(/\r\n/g, '\n')
      .replace(/ +/g, ' ')
      .replace(/\n\s*\n+/g, '\n\n')
      .trim();

    return NextResponse.json({ 
      text: cleanedText,
      pageCount: parsedData.numpages,
      info: parsedData.info
    });
  } catch (error: any) {
    console.error('PDF parsing error:', error);
    return NextResponse.json({ 
      error: 'Failed to parse PDF file.', 
      details: error.message 
    }, { status: 500 });
  }
}
export const maxDuration = 60; // Vercel function timeout config (if deployed on Hobby/Pro)
