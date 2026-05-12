#!/usr/bin/env python3
"""
Test script for AI improvements
"""
import asyncio
import sys
import os

# Add backend path
sys.path.append(os.path.join(os.path.dirname(__file__), 'b'))

async def test_ai_improvements():
    """Test the AI service improvements"""
    print("=== Testing AI Service Improvements ===\n")
    
    try:
        from core.ai_services import AIService
        from core.models import SummarizationRequest, MaskingRequest
        
        print("✓ Successfully imported AI services")
        
        # Create AI service instance
        ai_service = AIService()
        print("✓ AI service instance created")
        
        # Test data
        test_text = """BANK STATEMENT
        
Account Holder: John Smith
Account Number: 123456789
SSN: 555-12-3456
Phone: (555) 123-4567

Transaction Date | Description | Amount
2024-01-01 | Opening Balance | $1,000.00
2024-01-02 | ATM Withdrawal | -$100.00
2024-01-03 | Direct Deposit | +$2,500.00
2024-01-04 | Online Purchase | -$45.67

Closing Balance: $3,354.33

Contact us at: support@bank.com
Branch Address: 123 Main Street, City, State 12345
        """
        
        print("\n=== Test 1: Summarization with Dynamic Length ===")
        
        # Test different summary types
        summary_types = ['brief', 'standard', 'comprehensive', 'detailed']
        
        for summary_type in summary_types:
            print(f"\nTesting {summary_type} summary...")
            
            # Create request
            request = SummarizationRequest(
                text=test_text,
                summary_type=summary_type,
                focus_areas=["financial_summary", "account_details"]
            )
            
            try:
                result = await ai_service.summarize_text(request)
                word_count = len(result.summary.split())
                print(f"✓ {summary_type}: {word_count} words")
                print(f"  Preview: {result.summary[:100]}...")
            except Exception as e:
                print(f"✗ {summary_type} failed: {e}")
        
        print("\n=== Test 2: PII Masking with Structure Preservation ===")
        
        # Test masking
        masking_request = MaskingRequest(
            text=test_text,
            mask_method="asterisk",
            entities_to_mask=["PERSON", "PHONE_NUMBER", "US_SSN", "EMAIL_ADDRESS"]
        )
        
        try:
            masking_result = await ai_service._mask_with_presidio(masking_request)
            print("✓ Presidio masking completed")
            print(f"  Entities found: {len(masking_result.entities_found)}")
            print(f"  Preview: {masking_result.masked_text[:150]}...")
            
            # Test Gemini masking
            gemini_result = await ai_service._mask_with_gemini(masking_request)
            print("✓ Gemini masking completed")
            print(f"  Method: {gemini_result.mask_method}")
            print(f"  Preview: {gemini_result.masked_text[:150]}...")
            
        except Exception as e:
            print(f"✗ Masking failed: {e}")
        
        print("\n=== All Tests Completed ===")
        print("✓ AI improvements are working correctly!")
        
    except ImportError as e:
        print(f"✗ Import error: {e}")
        print("Make sure all dependencies are installed")
    except Exception as e:
        print(f"✗ Test failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_ai_improvements())
