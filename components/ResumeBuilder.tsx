import React, { useState } from 'react';
import { Button } from './Button';
import { generateResume } from '../services/geminiService';
import { FileText, Briefcase, GraduationCap, User, Sparkles, Loader2, Edit3, CheckCircle } from 'lucide-react';

interface ResumeBuilderProps {
  onGenerate: (content: string) => void;
  onCancel: () => void;
}

export const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ onGenerate, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [generatedContent, setGeneratedContent] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: '',
    summary: '',
    experience: '',
    skills: '',
    education: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const resumeContent = await generateResume(formData);
      setGeneratedContent(resumeContent);
      setStep(3);
    } catch (error) {
      console.error("Failed to generate", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalize = () => {
    onGenerate(generatedContent);
  };

  const renderStep1 = () => (
    <div className="space-y-4 animate-fade-in-up">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
        <User size={20} className="mr-2 text-indigo-500" /> Personal Details
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
          <input name="fullName" value={formData.fullName} onChange={handleChange} className="w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" placeholder="John Doe" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Target Role</label>
          <input name="role" value={formData.role} onChange={handleChange} className="w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" placeholder="Software Engineer" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
          <input name="email" value={formData.email} onChange={handleChange} className="w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" placeholder="john@example.com" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
          <input name="phone" value={formData.phone} onChange={handleChange} className="w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" placeholder="+1 234 567 890" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Professional Summary (Draft)</label>
        <textarea 
          name="summary" 
          value={formData.summary} 
          onChange={handleChange} 
          className="w-full p-2 border rounded-md text-sm h-20 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" 
          placeholder="Briefly describe yourself. AI will polish this." 
        />
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4 animate-fade-in-up">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
        <Briefcase size={20} className="mr-2 text-indigo-500" /> Experience & Skills
      </h3>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Work Experience</label>
        <textarea 
          name="experience" 
          value={formData.experience} 
          onChange={handleChange} 
          className="w-full p-2 border rounded-md text-sm h-24 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" 
          placeholder="Company Name - Role (Year)&#10;- Achieved X&#10;- Managed Y" 
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Skills (Comma separated)</label>
        <input 
          name="skills" 
          value={formData.skills} 
          onChange={handleChange} 
          className="w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" 
          placeholder="React, TypeScript, Project Management, SEO" 
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Education</label>
        <textarea 
          name="education" 
          value={formData.education} 
          onChange={handleChange} 
          className="w-full p-2 border rounded-md text-sm h-16 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100" 
          placeholder="University Name - Degree (Year)" 
        />
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4 animate-fade-in-up h-[400px] flex flex-col">
       <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Edit3 size={20} className="mr-2 text-indigo-500" /> Review & Edit
          </h3>
          <span className="text-xs text-gray-400">Markdown Preview</span>
       </div>
       <div className="flex-1 relative">
         <textarea
            value={generatedContent}
            onChange={(e) => setGeneratedContent(e.target.value)}
            className="w-full h-full p-4 border rounded-md text-sm font-mono bg-gray-50 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200 focus:bg-white dark:focus:bg-gray-800 resize-none custom-scrollbar leading-relaxed"
            placeholder="Generating..."
         />
       </div>
       <p className="text-xs text-gray-500 italic">
         You can make final edits to the Markdown above before creating the note.
       </p>
    </div>
  );

  return (
    <div className="p-1">
      <div className="mb-6 flex justify-center">
        <div className="flex items-center space-x-2">
          {/* Step 1 Indicator */}
          <div className={`w-3 h-3 rounded-full transition-colors ${step >= 1 ? 'bg-indigo-600' : 'bg-gray-300'}`} />
          <div className={`w-8 h-1 bg-gray-200`}>
             <div className={`h-full bg-indigo-600 transition-all ${step >= 2 ? 'w-full' : 'w-0'}`} />
          </div>
          {/* Step 2 Indicator */}
          <div className={`w-3 h-3 rounded-full transition-colors ${step >= 2 ? 'bg-indigo-600' : 'bg-gray-300'}`} />
          <div className={`w-8 h-1 bg-gray-200`}>
             <div className={`h-full bg-indigo-600 transition-all ${step >= 3 ? 'w-full' : 'w-0'}`} />
          </div>
          {/* Step 3 Indicator */}
          <div className={`w-3 h-3 rounded-full transition-colors ${step >= 3 ? 'bg-indigo-600' : 'bg-gray-300'}`} />
        </div>
      </div>

      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}

      <div className="flex justify-between mt-8 pt-4 border-t border-gray-100 dark:border-gray-700">
        <Button variant="ghost" onClick={step === 1 ? onCancel : () => setStep(step - 1)}>
          {step === 1 ? 'Cancel' : 'Back'}
        </Button>
        
        {step === 1 && (
          <Button onClick={() => setStep(2)}>Next</Button>
        )}

        {step === 2 && (
          <Button 
            onClick={handleSubmit} 
            disabled={loading}
            icon={loading ? <Loader2 className="animate-spin" size={16}/> : <Sparkles size={16} />}
          >
            {loading ? 'Building Resume...' : 'Generate Resume'}
          </Button>
        )}

        {step === 3 && (
           <Button 
             onClick={handleFinalize} 
             variant="primary"
             icon={<CheckCircle size={16} />}
           >
             Create Note
           </Button>
        )}
      </div>
    </div>
  );
};
