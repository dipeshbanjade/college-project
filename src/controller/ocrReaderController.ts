import { Request, Response } from "express";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { createWorker } from "tesseract.js";

const OCR_LANGUAGES = "eng";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const plainTextToHtml = (value: string) => {
  const blocks = value.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  return blocks
    .map((block) => {
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      if (!lines.length) return "";
      return lines
        .map((line) => {
          const words = line.split(/\s+/).filter(Boolean);
          const isUppercaseHeading =
            line.length <= 100 && /^[A-Z0-9][A-Z0-9\s:?!-]{3,}$/.test(line);
          const isTitleCaseHeading =
            line.length <= 90 &&
            words.length <= 12 &&
            !/[.!?]$/.test(line) &&
            words.filter((word) => /^[A-Z][a-z]/.test(word)).length >=
              Math.max(1, Math.ceil(words.length / 2));
          const content = escapeHtml(line);
          if (isUppercaseHeading || isTitleCaseHeading || line.endsWith(":")) {
            return `<h2>${content}</h2>`;
          }
          return `<p>${content}</p>`;
        })
        .join("");
    })
    .filter(Boolean)
    .join("");
};

class OcrReaderController {
  async read(req: Request, res: Response): Promise<void> {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please upload an image, PDF, or DOCX file",
      });
      return;
    }

    try {
      let text = "";
      let html = "";
      if (file.mimetype === "application/pdf") {
        const parser = new PDFParse({ data: file.buffer });
        try {
          text = (await parser.getText()).text;
          html = plainTextToHtml(text);
        } finally {
          await parser.destroy();
        }
      } else if (
        file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        html = (await mammoth.convertToHtml({ buffer: file.buffer })).value;
        text = html
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      } else if (file.mimetype.startsWith("image/")) {
        const worker = await createWorker(OCR_LANGUAGES);
        try {
          text = (await worker.recognize(file.buffer)).data.text;
          html = plainTextToHtml(text);
        } finally {
          await worker.terminate();
        }
      }

      const cleanedText = text
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .trim();
      if (!cleanedText) {
        res.status(422).json({
          success: false,
          message: "No readable text was found in the uploaded file",
        });
        return;
      }
      res.status(200).json({
        success: true,
        text: cleanedText,
        html: html || plainTextToHtml(cleanedText),
        fileName: file.originalname,
      });
    } catch (error: any) {
      res.status(422).json({
        success: false,
        message: `Could not read ${file.originalname}: ${error.message}`,
      });
    }
  }
}

export default new OcrReaderController();
