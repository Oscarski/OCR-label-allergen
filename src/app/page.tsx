'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UserProfile, OCRResult, AnalysisResult, AllergenType } from '@/lib/schema';

export default function Home() {
  const [userProfile, setUserProfile] = useState<UserProfile>({
    allergies: [],
    treatMayContainAsRisk: false,
  });
  
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [shareSlug, setShareSlug] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setIsProcessing(true);
    setProcessingStatus('Uploading file...');
    setError(null);
    setOcrResult(null);
    setAnalysisResult(null);
    setShareSlug(null);
    
    try {
      // Step 1: Perform OCR
      setProcessingStatus('Performing OCR...');
      const formData = new FormData();
      formData.append('file', file);
      
      const ocrResponse = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      });
      
      if (!ocrResponse.ok) {
        const errorData = await ocrResponse.json();
        throw new Error(errorData.error || 'OCR failed');
      }
      
      const ocrData = await ocrResponse.json();
      setOcrResult(ocrData);
      setCurrentPage(1);
      
      // Step 2: Perform analysis with status updates
      setProcessingStatus('Analyzing allergens...');
      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ocr: ocrData,
          profile: userProfile,
        }),
      });
      
      if (!analyzeResponse.ok) {
        const errorData = await analyzeResponse.json();
        throw new Error(errorData.error || 'Analysis failed');
      }
      
      const analysisData = await analyzeResponse.json();
      setAnalysisResult(analysisData);
      setProcessingStatus('Analysis complete!');
      
    } catch (err) {
      console.error('Processing error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred during processing');
      setProcessingStatus('');
    } finally {
      setIsProcessing(false);
      // Clear status after a delay
      setTimeout(() => setProcessingStatus(''), 2000);
    }
  }, [userProfile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.bmp', '.webp'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const handleAllergyChange = (allergen: AllergenType, checked: boolean) => {
    setUserProfile(prev => ({
      ...prev,
      allergies: checked
        ? [...prev.allergies, allergen]
        : prev.allergies.filter(a => a !== allergen),
    }));
    
    // Re-analyze if we have OCR result
    if (ocrResult) {
      const newProfile = {
        ...userProfile,
        allergies: checked
          ? [...userProfile.allergies, allergen]
          : userProfile.allergies.filter(a => a !== allergen),
      };
      
      analyzeWithProfile(newProfile);
    }
  };

  const analyzeWithProfile = async (profile: UserProfile) => {
    if (!ocrResult) return;
    
    setIsProcessing(true);
    setProcessingStatus('Re-analyzing with new profile...');
    
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ocr: ocrResult,
          profile,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }
      
      const analysisData = await response.json();
      setAnalysisResult(analysisData);
      setProcessingStatus('Re-analysis complete!');
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
      setProcessingStatus('');
    } finally {
      setIsProcessing(false);
      setTimeout(() => setProcessingStatus(''), 2000);
    }
  };

  const handleShare = async () => {
    if (!analysisResult) return;
    
    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          result: analysisResult,
          ocr: ocrResult,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Share failed');
      }
      
      const { slug } = await response.json();
      setShareSlug(slug);
      
      // Copy to clipboard
      const shareUrl = `${window.location.origin}?share=${slug}`;
      await navigator.clipboard.writeText(shareUrl);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Share failed');
    }
  };

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'SAFE': return 'text-green-600 bg-green-50 border-green-200';
      case 'CAUTION': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'DANGER': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getVerdictIcon = (verdict: string) => {
    switch (verdict) {
      case 'SAFE': return '✅';
      case 'CAUTION': return '⚠️';
      case 'DANGER': return '��';
      default: return '❓';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Document OCR Allergen Analyzer
          </h1>
          <p className="text-lg text-gray-600">
            Upload images or PDFs to detect allergens and get safety verdicts
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Upload and Profile */}
          <div className="space-y-6">
            {/* File Upload */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Document</h2>
              
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <input {...getInputProps()} />
                <div className="space-y-2">
                  <div className="text-4xl">📄</div>
                  {isDragActive ? (
                    <p className="text-blue-600">Drop the file here...</p>
                  ) : (
                    <div>
                      <p className="text-gray-600">
                        Drag & drop a file here, or click to select
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Supports images (JPG, PNG, GIF, BMP, WebP) and PDFs
                      </p>
                    </div>
                  )}
                </div>
              </div>
              
              {isProcessing && (
                <div className="mt-4 text-center">
                  <div className="inline-flex items-center space-x-2 text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span>{processingStatus || 'Processing document...'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Allergies</h2>
              
              <div className="space-y-3">
                {(['milk', 'gluten', 'nuts', 'peanuts', 'soy', 'sesame'] as AllergenType[]).map((allergen) => (
                  <label key={allergen} className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={userProfile.allergies.includes(allergen)}
                      onChange={(e) => handleAllergyChange(allergen, e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm font-medium text-gray-700 capitalize">
                      {allergen}
                    </span>
                  </label>
                ))}
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={userProfile.treatMayContainAsRisk}
                    onChange={(e) => setUserProfile(prev => ({
                      ...prev,
                      treatMayContainAsRisk: e.target.checked,
                    }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">
                    Treat &quot;may contain&quot; as risk
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Center/Right Column - Results */}
          <div className="lg:col-span-2 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex">
                  <div className="text-red-400">⚠️</div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Error</h3>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                    <button 
                      onClick={() => setError(null)}
                      className="text-xs text-red-600 hover:text-red-800 mt-2 underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {analysisResult && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Analysis Results</h2>
                
                {/* Verdict Card */}
                <div className={`rounded-lg border-2 p-4 mb-6 ${getVerdictColor(analysisResult.verdict)}`}>
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{getVerdictIcon(analysisResult.verdict)}</span>
                    <div>
                      <h3 className="text-lg font-semibold">Verdict: {analysisResult.verdict}</h3>
                      <p className="text-sm opacity-75">
                        {analysisResult.reasons.join('; ')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{analysisResult.stats.direct}</div>
                    <div className="text-sm text-gray-600">Direct</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{analysisResult.stats.mayContain}</div>
                    <div className="text-sm text-gray-600">May Contain</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{analysisResult.stats.pages}</div>
                    <div className="text-sm text-gray-600">Pages</div>
                  </div>
                </div>

                {/* Matches */}
                {analysisResult.matches.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-900 mb-3">Detected Matches</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {analysisResult.matches.map((match, index) => (
                        <div
                          key={index}
                          className={`p-3 rounded-lg border ${
                            match.kind === 'DIRECT' ? 'bg-red-50 border-red-200' :
                            match.kind === 'MAY_CONTAIN' ? 'bg-yellow-50 border-yellow-200' :
                            'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-medium text-sm">
                                {match.allergen ? match.allergen.toUpperCase() : 'INFO'}
                              </span>
                              <span className="ml-2 text-xs text-gray-600">
                                {match.kind}
                              </span>
                            </div>
                            <span className="text-xs text-gray-500">
                              Page {match.page}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">&quot;{match.phrase}&quot;</p>
                          <div className="text-xs text-gray-500 mt-1">
                            Confidence: {Math.round(match.confidence * 100)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-6 flex space-x-3">
                  <button
                    onClick={handleShare}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Share Results
                  </button>
                  
                  {shareSlug && (
                    <div className="px-4 py-2 bg-green-100 text-green-800 rounded-lg text-sm">
                      ✅ Copied to clipboard!
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* OCR Text Display */}
            {ocrResult && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Extracted Text</h2>
                
                {ocrResult.pages.length > 1 && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Page {currentPage} of {ocrResult.pages.length}
                    </label>
                    <div className="flex space-x-2">
                      {ocrResult.pages.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentPage(index + 1)}
                          className={`px-3 py-1 text-sm rounded ${
                            currentPage === index + 1
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          {index + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">
                    {ocrResult.pages.find(p => p.page === currentPage)?.text || 'No text found'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
