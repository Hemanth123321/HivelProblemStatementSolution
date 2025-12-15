/**
 * ============================================================================
 * SHAMIR'S SECRET SHARING - POLYNOMIAL RECONSTRUCTION
 * ============================================================================
 * 
 * Problem: Given encoded polynomial points in various bases, decode them and
 * use Lagrange interpolation to find the secret (constant term at x=0).
 * 
 * Mathematical Background:
 * - A polynomial of degree k-1 can be uniquely determined by k points
 * - Shamir's Secret Sharing encodes a secret as the constant term c of a polynomial
 * - Given k points (x₁,y₁), (x₂,y₂), ..., (xₖ,yₖ), we reconstruct P(x)
 * - The secret is P(0) = c
 * 
 * Lagrange Interpolation Formula:
 * P(x) = Σ yᵢ × Lᵢ(x) where Lᵢ(x) = Π(x - xⱼ)/(xᵢ - xⱼ) for j ≠ i
 * 
 * For x=0: P(0) = Σ yᵢ × Π(-xⱼ)/(xᵢ - xⱼ)
 */

const fs = require('fs');

/**
 * Decodes a value from given base to decimal BigInt
 */
function decodeFromBase(value, base) {
    value = value.trim();
    
    let isNegative = false;
    if (value.startsWith('-')) {
        isNegative = true;
        value = value.substring(1);
    }
    
    let result = 0n;
    const baseBigInt = BigInt(base);
    
    for (let i = 0; i < value.length; i++) {
        const char = value[i];
        let digitValue;
        
        if (char >= '0' && char <= '9') {
            digitValue = char.charCodeAt(0) - '0'.charCodeAt(0);
        } else if (char >= 'A' && char <= 'Z') {
            digitValue = char.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
        } else if (char >= 'a' && char <= 'z') {
            digitValue = char.charCodeAt(0) - 'a'.charCodeAt(0) + 10;
        } else {
            throw new Error(`Invalid character: ${char}`);
        }
        
        if (digitValue >= base) {
            throw new Error(`Digit ${char} invalid for base ${base}`);
        }
        
        result = result * baseBigInt + BigInt(digitValue);
    }
    
    return isNegative ? -result : result;
}

/**
 * Lagrange Interpolation to find P(0) - the secret
 * 
 * Formula: P(0) = Σ yᵢ × Π(-xⱼ)/(xᵢ - xⱼ) for all i, j where j ≠ i
 */
function lagrangeInterpolation(points, k) {
    let secret = 0n;
    
    // Use only first k points
    const selectedPoints = points.slice(0, k);
    
    for (let i = 0; i < k; i++) {
        const xi = selectedPoints[i].x;
        const yi = selectedPoints[i].y;
        
        let numerator = 1n;
        let denominator = 1n;
        
        // Calculate Lagrange basis polynomial at x=0
        for (let j = 0; j < k; j++) {
            if (i !== j) {
                const xj = selectedPoints[j].x;
                numerator *= -xj;  // (0 - xj) = -xj
                denominator *= (xi - xj);
            }
        }
        
        // Add term: yi × Li(0)
        const term = (yi * numerator) / denominator;
        secret += term;
    }
    
    return secret;
}

/**
 * Parse JSON test case and extract points
 */
function parseTestCase(data) {
    const n = data.keys.n;
    const k = data.keys.k;
    const points = [];
    
    // Extract all points from JSON (keys are "1", "2", "3", etc.)
    for (let i = 1; i <= n; i++) {
        const key = i.toString();
        if (data[key]) {
            const point = data[key];
            const base = parseInt(point.base);
            const value = point.value;
            
            const x = BigInt(i);
            const y = decodeFromBase(value, base);
            
            points.push({ x, y, originalBase: base, originalValue: value });
        }
    }
    
    return { n, k, points };
}

/**
 * Process and display results for a test case
 */
function processTestCase(testData, testName) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`  ${testName}`);
    console.log("=".repeat(60));
    
    const { n, k, points } = parseTestCase(testData);
    
    console.log(`\nTest Case Parameters:`);
    console.log(`  n (total roots provided): ${n}`);
    console.log(`  k (minimum roots required): ${k}`);
    console.log(`  Polynomial degree: ${k - 1}`);
    
    console.log(`\nDecoded Points:`);
    console.log("-".repeat(60));
    
    points.forEach((point, index) => {
        console.log(`Point ${index + 1}:`);
        console.log(`  x = ${point.x}`);
        console.log(`  y = ${point.y}`);
        console.log(`  (decoded from base ${point.originalBase}: "${point.originalValue}")`);
    });
    
    // Use Lagrange interpolation to find the secret
    const secret = lagrangeInterpolation(points, k);
    
    console.log(`\n${"*".repeat(60)}`);
    console.log(`  SECRET (Constant term c): ${secret}`);
    console.log("*".repeat(60));
    
    return secret;
}

/**
 * Main execution
 */
function main() {
    try {
        // Check if JSON file is provided
        const args = process.argv.slice(2);
        
        if (args.length === 0) {
            console.log("\n╔════════════════════════════════════════════════════════╗");
            console.log("║     SHAMIR'S SECRET SHARING - DECODER                  ║");
            console.log("║     Polynomial Reconstruction using Lagrange           ║");
            console.log("╚════════════════════════════════════════════════════════╝");
            console.log("\nUsage: node shamirs_secret.js <test_case.json>");
            console.log("\nExample JSON format:");
            console.log(`{
  "keys": {
    "n": 4,
    "k": 3
  },
  "1": {
    "base": "10",
    "value": "4"
  },
  "2": {
    "base": "2",
    "value": "111"
  },
  "3": {
    "base": "10",
    "value": "12"
  },
  "6": {
    "base": "4",
    "value": "213"
  }
}`);
            return;
        }
        
        const filename = args[0];
        console.log(`\nReading file: ${filename}`);
        
        // Read and parse JSON file
        const content = fs.readFileSync(filename, 'utf8');
        const testData = JSON.parse(content);
        
        // Process the test case
        const secret = processTestCase(testData, `Analysis of ${filename}`);
        
        // Save output
        const output = {
            filename: filename,
            n: testData.keys.n,
            k: testData.keys.k,
            secret: secret.toString()
        };
        
        const outputFilename = 'output.txt';
        const outputContent = `
${"=".repeat(60)}
SHAMIR'S SECRET SHARING - RESULT
${"=".repeat(60)}

Input File: ${filename}
Total Points (n): ${testData.keys.n}
Required Points (k): ${testData.keys.k}
Polynomial Degree: ${testData.keys.k - 1}

SECRET (Constant term): ${secret}

${"=".repeat(60)}
`;
        
        fs.writeFileSync(outputFilename, outputContent);
        console.log(`\n✓ Output saved to ${outputFilename}`);
        
    } catch (error) {
        console.error(`\nError: ${error.message}`);
        if (error.code === 'ENOENT') {
            console.error(`File not found: ${error.path}`);
        }
        process.exit(1);
    }
}

// Run the program
main();

/**
 * ============================================================================
 * MATHEMATICAL EXPLANATION
 * ============================================================================
 * 
 * Shamir's Secret Sharing:
 * - Split a secret into n shares
 * - Any k shares can reconstruct the secret
 * - Fewer than k shares reveal nothing
 * 
 * How it works:
 * 1. Create a random polynomial P(x) of degree k-1 with P(0) = secret
 * 2. Generate n points: (1, P(1)), (2, P(2)), ..., (n, P(n))
 * 3. Distribute these points as shares
 * 4. To recover: Use k points with Lagrange interpolation to find P(0)
 * 
 * Lagrange Interpolation at x=0:
 * P(0) = Σ[i=1 to k] yᵢ × Π[j≠i] (-xⱼ)/(xᵢ - xⱼ)
 * 
 * Example from Test Case 1:
 * - k=3, so polynomial degree = 2
 * - Points: (1,4), (2,7), (3,12)
 * - Using Lagrange: P(0) = secret
 * 
 * ============================================================================
 * GITHUB SUBMISSION STRUCTURE
 * ============================================================================
 * 
 * shamirs-secret-sharing/
 * ├── shamirs_secret.js      (this file)
 * ├── test_cases/
 * │   ├── testcase1.json
 * │   └── testcase2.json
 * ├── output.txt             (program output)
 * └── README.md
 * 
 * Run: node shamirs_secret.js test_cases/testcase1.json
 * ============================================================================
 */