"""
Simplified Document Processing
"""
import os
import tempfile
import mimetypes
from typing import Optional, Tuple
import logging

import PyPDF2
import docx
from PIL import Image
import pytesseract
import fitz  # PyMuPDF

from .models import DocumentMetadata, DocumentResponse

logger = logging.getLogger(__name__)

class SimpleDocumentProcessor:
    """Simplified document processor"""
    
    def __init__(self):
        self.supported_types = {
            'application/pdf': self._extract_pdf,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': self._extract_docx,
            'text/plain': self._extract_text,
            'image/jpeg': self._extract_image,
            'image/png': self._extract_image,
            'image/tiff': self._extract_image
        }
    
    async def process_document(self, file_content: bytes, filename: str, use_ocr: bool = True) -> DocumentResponse:
        """Process document and extract text"""
        try:
            # Detect file type
            file_type = self._detect_type(file_content, filename)
            
            if file_type not in self.supported_types:
                raise ValueError(f"Unsupported file type: {file_type}")
            
            # Save to temp file
            temp_path = self._save_temp(file_content, filename)
            
            try:
                # Extract text
                extractor = self.supported_types[file_type]
                text, method = await extractor(temp_path, use_ocr)
                
                # Create metadata
                metadata = DocumentMetadata(
                    filename=filename,
                    file_type=file_type,
                    file_size_bytes=len(file_content),
                    character_count=len(text),
                    word_count=len(text.split()) if text else 0,
                    extraction_method=method
                )
                
                # Create preview (first 500 chars)
                preview = text[:500] + "..." if len(text) > 500 else text
                
                return DocumentResponse(
                    message="Document processed successfully",
                    text=text,
                    metadata=metadata,
                    preview=preview
                )
                
            finally:
                # Cleanup
                if os.path.exists(temp_path):
                    os.remove(temp_path)
                
        except Exception as e:
            logger.error(f"Document processing failed: {e}")
            raise
    
    def _detect_type(self, content: bytes, filename: str) -> str:
        """Detect file type"""
        mime_type, _ = mimetypes.guess_type(filename)
        if mime_type and mime_type in self.supported_types:
            return mime_type
        
        # Content-based detection
        if content.startswith(b'%PDF'):
            return 'application/pdf'
        elif content.startswith(b'PK'):
            return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        elif content.startswith(b'\xff\xd8\xff'):
            return 'image/jpeg'
        elif content.startswith(b'\x89PNG'):
            return 'image/png'
        else:
            return 'text/plain'
    
    def _save_temp(self, content: bytes, filename: str) -> str:
        """Save to temporary file"""
        temp_dir = tempfile.gettempdir()
        temp_path = os.path.join(temp_dir, f"doc_{hash(content)}_{filename}")
        
        with open(temp_path, 'wb') as f:
            f.write(content)
        
        return temp_path
    
    async def _extract_pdf(self, file_path: str, use_ocr: bool) -> Tuple[str, str]:
        """Extract text from PDF"""
        text = ""
        method = "direct"
        
        try:
            # Try PyMuPDF first
            doc = fitz.open(file_path)
            
            for page in doc:
                page_text = page.get_text()
                
                # If no text and OCR enabled, try OCR
                if not page_text.strip() and use_ocr:
                    try:
                        pix = page.get_pixmap()
                        img_data = pix.tobytes("png")
                        
                        # Save temp image
                        temp_img = file_path + "_temp.png"
                        with open(temp_img, "wb") as f:
                            f.write(img_data)
                        
                        try:
                            page_text = pytesseract.image_to_string(Image.open(temp_img))
                            method = "ocr"
                        finally:
                            if os.path.exists(temp_img):
                                os.remove(temp_img)
                    except:
                        pass
                
                text += page_text + "\n"
            
            doc.close()
            
        except Exception as e:
            # Fallback to PyPDF2
            try:
                with open(file_path, 'rb') as file:
                    reader = PyPDF2.PdfReader(file)
                    for page in reader.pages:
                        text += page.extract_text() + "\n"
            except:
                raise ValueError("Failed to extract PDF text")
        
        return text.strip(), method
    
    async def _extract_docx(self, file_path: str, use_ocr: bool) -> Tuple[str, str]:
        """Extract text from DOCX"""
        try:
            doc = docx.Document(file_path)
            text = ""
            
            # Extract paragraphs
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            
            # Extract tables
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        text += cell.text + " "
                    text += "\n"
            
            return text.strip(), "direct"
            
        except Exception as e:
            raise ValueError("Failed to extract DOCX text")
    
    async def _extract_text(self, file_path: str, use_ocr: bool) -> Tuple[str, str]:
        """Extract text from plain text file"""
        try:
            encodings = ['utf-8', 'latin-1', 'cp1252']
            
            for encoding in encodings:
                try:
                    with open(file_path, 'r', encoding=encoding) as file:
                        return file.read(), "direct"
                except UnicodeDecodeError:
                    continue
            
            raise ValueError("Failed to decode text file")
            
        except Exception as e:
            raise ValueError("Failed to extract text")
    
    async def _extract_image(self, file_path: str, use_ocr: bool) -> Tuple[str, str]:
        """Extract text from image using OCR"""
        if not use_ocr:
            raise ValueError("OCR disabled")
        
        try:
            image = Image.open(file_path)
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            text = pytesseract.image_to_string(image)
            return text.strip(), "ocr"
            
        except Exception as e:
            raise ValueError("Failed to extract image text")

# Global instance
doc_processor = SimpleDocumentProcessor()
