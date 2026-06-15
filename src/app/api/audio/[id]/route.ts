import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Await params as it is a Promise in Next.js 16+
  const { id } = await params;

  // Clean id to prevent directory traversal (allow alphanumeric, underscore, hyphen)
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, "");

  const filePath = path.join(
    process.cwd(),
    "src",
    "data",
    "audio",
    `${cleanId}.wav`
  );

  if (!fs.existsSync(filePath)) {
    return new NextResponse("Audio file not found", { status: 404 });
  }

  try {
    const fileBuffer = fs.readFileSync(filePath);
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Error reading audio file:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
