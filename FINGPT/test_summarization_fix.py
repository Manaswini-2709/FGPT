"""
Test the pure summarization fix
"""
import asyncio
import requests
import json

async def test_pure_summarization():
    print("=== TESTING PURE SUMMARIZATION FIX ===")
    
    # Test data - comprehensive summary should be 300-600 words
    test_data = {
        "text": """Financial Technology (FinTech) has revolutionized the banking industry by introducing innovative digital solutions that enhance customer experience, reduce operational costs, and improve financial inclusion. The sector encompasses various areas including digital payments, lending platforms, wealth management, insurance technology (InsurTech), and regulatory technology (RegTech).

Digital payment systems have experienced unprecedented growth, with mobile payment solutions like Apple Pay, Google Pay, and various cryptocurrency platforms transforming how consumers conduct transactions. These platforms offer convenience, security features such as biometric authentication, and real-time transaction processing that traditional banking systems often struggle to match.

Peer-to-peer lending platforms have disrupted traditional banking by connecting borrowers directly with investors, eliminating intermediaries and often providing more competitive rates. Companies like LendingClub and Prosper have demonstrated how technology can streamline the lending process, using sophisticated algorithms to assess credit risk and automate decision-making.

Robo-advisors in wealth management use artificial intelligence and machine learning algorithms to provide automated investment advice and portfolio management services. These platforms typically charge lower fees than traditional financial advisors while offering 24/7 accessibility and personalized investment strategies based on individual risk tolerance and financial goals.

The regulatory landscape continues to evolve as governments worldwide grapple with balancing innovation encouragement and consumer protection. Open banking initiatives in Europe and other regions have mandated that traditional banks share customer data with authorized third-party providers, fostering competition and innovation while maintaining strict security standards.

Blockchain technology and cryptocurrencies represent another frontier in FinTech, offering potential solutions for cross-border payments, smart contracts, and decentralized finance (DeFi) applications. However, regulatory uncertainty and volatility concerns continue to challenge widespread adoption.

The COVID-19 pandemic accelerated FinTech adoption as consumers increasingly relied on digital financial services. This shift has prompted traditional financial institutions to accelerate their digital transformation initiatives and form strategic partnerships with FinTech companies to remain competitive in an evolving marketplace.""",
        "min_length": 300,
        "max_length": 600,
        "model": "gemini-2.0-flash"
    }
    
    try:
        # Test the summarization endpoint
        print("Testing comprehensive summary (300-600 words)...")
        response = requests.post(
            "http://localhost:8000/summarize",
            json=test_data,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            result = response.json()
            summary = result.get("summary", "")
            word_count = len(summary.split())
            
            print(f"✅ Success! Summary generated:")
            print(f"📊 Word count: {word_count} (target: 300-600)")
            print(f"📝 Model used: {result.get('model_used', 'Unknown')}")
            print(f"⏱️ Processing time: {result.get('processing_time_ms', 0):.1f}ms")
            print(f"📖 Summary preview: {summary[:200]}...")
            
            if 300 <= word_count <= 600:
                print("🎉 SUCCESS: Word count is within target range!")
            elif word_count < 300:
                print(f"⚠️ WARNING: Summary too short ({word_count} words)")
            else:
                print(f"⚠️ WARNING: Summary too long ({word_count} words)")
                
        else:
            print(f"❌ Error: {response.status_code}")
            print(f"Response: {response.text}")
            
    except Exception as e:
        print(f"❌ Test failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_pure_summarization())
