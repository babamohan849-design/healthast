import React, { useState, useEffect, useRef } from 'react';
import { 
  AppView, 
  UserProfile, 
  VitalRecord, 
  Medication, 
  ChatMessage, 
  WellnessTip 
} from './types';
import { 
  ActivityIcon, 
  HeartIcon, 
  PillIcon, 
  AlertIcon, 
  UserIcon, 
  MessageCircleIcon,
  SendIcon,
  LeafIcon,
  HomeIcon,
  PlusIcon,
  TrashIcon
} from './components/Icons';
import VitalChart from './components/VitalChart';
import { analyzeSymptoms, getWellnessAdvice } from './services/geminiService';

// Initial Data
const INITIAL_PROFILE: UserProfile = {
  name: "Guest User",
  age: 30,
  gender: "Not specified",
  bloodType: "Unknown",
  emergencyContactName: "",
  emergencyContactPhone: "",
  conditions: []
};

function App() {
  // -- State Management --
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('ha_profile');
    return saved ? JSON.parse(saved) : INITIAL_PROFILE;
  });
  const [vitals, setVitals] = useState<VitalRecord[]>(() => {
    const saved = localStorage.getItem('ha_vitals');
    return saved ? JSON.parse(saved) : [];
  });
  const [medications, setMedications] = useState<Medication[]>(() => {
    const saved = localStorage.getItem('ha_meds');
    return saved ? JSON.parse(saved) : [];
  });

  // Chat States
  const [symptomChat, setSymptomChat] = useState<ChatMessage[]>([]);
  const [symptomInput, setSymptomInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Wellness State
  const [wellnessTopic, setWellnessTopic] = useState("");
  const [wellnessResponse, setWellnessResponse] = useState<string | null>(null);
  const [isWellnessLoading, setIsWellnessLoading] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem('ha_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('ha_vitals', JSON.stringify(vitals));
  }, [vitals]);

  useEffect(() => {
    localStorage.setItem('ha_meds', JSON.stringify(medications));
  }, [medications]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [symptomChat]);

  // -- Handlers --

  const handleSymptomSubmit = async () => {
    if (!symptomInput.trim()) return;
    
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: symptomInput,
      timestamp: Date.now()
    };

    setSymptomChat(prev => [...prev, userMsg]);
    setSymptomInput("");
    setIsTyping(true);

    const context = `Age: ${profile.age}, Gender: ${profile.gender}, Known conditions: ${profile.conditions.join(', ')}`;
    const responseText = await analyzeSymptoms([...symptomChat, userMsg], context);

    const aiMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: responseText,
      timestamp: Date.now()
    };

    setSymptomChat(prev => [...prev, aiMsg]);
    setIsTyping(false);
  };

  const handleWellnessSubmit = async () => {
    if(!wellnessTopic.trim()) return;
    setIsWellnessLoading(true);
    const context = `Age: ${profile.age}, Gender: ${profile.gender}, Goals: Improve general health.`;
    const response = await getWellnessAdvice(wellnessTopic, context);
    setWellnessResponse(response);
    setIsWellnessLoading(false);
  };

  const handleAddVital = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const type = formData.get('type') as string;
    const value = parseFloat(formData.get('value') as string);
    
    if (type && !isNaN(value)) {
      const newVital: VitalRecord = {
        id: Date.now().toString(),
        type: type as any,
        value,
        unit: type === 'temperature' ? '°C' : type === 'weight' ? 'kg' : 'bpm', // simplified logic
        timestamp: Date.now()
      };
      setVitals(prev => [...prev, newVital]);
      (e.target as HTMLFormElement).reset();
    }
  };

  const handleAddMedication = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const time = formData.get('time') as string;
    
    if (name && time) {
      const newMed: Medication = {
        id: Date.now().toString(),
        name,
        dosage: formData.get('dosage') as string || '1 pill',
        time,
        taken: false
      };
      setMedications(prev => [...prev, newMed]);
      (e.target as HTMLFormElement).reset();
    }
  };

  const handleSOS = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        const mapLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
        const msg = `SOS! I need help. My location: ${mapLink}`;
        const phone = profile.emergencyContactPhone || "119"; // 119 is standard emergency in Sri Lanka
        
        // This attempts to open the SMS app
        window.open(`sms:${phone}?body=${encodeURIComponent(msg)}`, '_blank');
        
        // Also prompts to call
        setTimeout(() => {
           window.location.href = `tel:${phone}`;
        }, 1000);
      }, (error) => {
        alert("Could not get location. Calling emergency contact.");
        const phone = profile.emergencyContactPhone || "119";
        window.location.href = `tel:${phone}`;
      });
    } else {
      alert("Geolocation not supported. Calling emergency contact.");
        const phone = profile.emergencyContactPhone || "119";
        window.location.href = `tel:${phone}`;
    }
  };

  // -- Render Helpers --

  const renderNav = () => (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50 md:relative md:border-t-0 md:border-r md:w-64 md:h-screen md:flex-col md:justify-start md:p-4">
      <div className="hidden md:block mb-8 px-4">
        <h1 className="text-2xl font-bold text-healthBlue">HealthAst AI</h1>
        <p className="text-xs text-slate-400">Your Personal Health Companion</p>
      </div>
      <div className="flex justify-around items-center h-16 md:h-auto md:flex-col md:space-y-2">
        <NavBtn icon={<HomeIcon />} label="Home" active={currentView === AppView.DASHBOARD} onClick={() => setCurrentView(AppView.DASHBOARD)} />
        <NavBtn icon={<MessageCircleIcon />} label="Symptoms" active={currentView === AppView.SYMPTOM_CHECKER} onClick={() => setCurrentView(AppView.SYMPTOM_CHECKER)} />
        <NavBtn icon={<ActivityIcon />} label="Vitals" active={currentView === AppView.VITALS} onClick={() => setCurrentView(AppView.VITALS)} />
        <NavBtn icon={<PillIcon />} label="Meds" active={currentView === AppView.REMINDERS} onClick={() => setCurrentView(AppView.REMINDERS)} />
        <NavBtn icon={<LeafIcon />} label="Wellness" active={currentView === AppView.WELLNESS} onClick={() => setCurrentView(AppView.WELLNESS)} />
        <NavBtn icon={<UserIcon />} label="Profile" active={currentView === AppView.PROFILE} onClick={() => setCurrentView(AppView.PROFILE)} />
      </div>
    </nav>
  );

  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Hello, {profile.name.split(' ')[0]}</h2>
          <p className="text-slate-500">How are you feeling today?</p>
        </div>
        <button onClick={handleSOS} className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 animate-pulse">
          <AlertIcon className="w-6 h-6" />
          <span>SOS</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div 
          onClick={() => setCurrentView(AppView.SYMPTOM_CHECKER)}
          className="bg-healthBlue text-white p-5 rounded-2xl shadow-lg cursor-pointer transform transition hover:scale-[1.02]"
        >
          <MessageCircleIcon className="w-8 h-8 mb-3 opacity-90" />
          <h3 className="font-semibold text-lg">Check Symptoms</h3>
          <p className="text-blue-100 text-sm">AI-powered analysis</p>
        </div>
        <div 
          onClick={() => setCurrentView(AppView.REMINDERS)}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 cursor-pointer transform transition hover:scale-[1.02]"
        >
          <PillIcon className="w-8 h-8 mb-3 text-accentGreen" />
          <h3 className="font-semibold text-lg text-slate-800">Medication</h3>
          <p className="text-slate-500 text-sm">{medications.filter(m => !m.taken).length} pending today</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="font-semibold text-slate-800 mb-4">Recent Vitals</h3>
        {vitals.length === 0 ? (
          <p className="text-slate-400 text-sm italic">No records yet. Go to Vitals to log.</p>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {vitals.slice(-3).reverse().map(v => (
              <div key={v.id} className="min-w-[100px] bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-xs text-slate-400 capitalize">{v.type}</p>
                <p className="text-xl font-bold text-slate-700">{v.value} <span className="text-xs font-normal">{v.unit}</span></p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-accentGreen to-green-400 p-5 rounded-2xl text-white shadow-lg">
        <h3 className="font-bold text-lg mb-1">Daily Wellness Tip</h3>
        <p className="opacity-90">Stay hydrated! Drinking water helps maintain blood pressure levels.</p>
      </div>
    </div>
  );

  const renderSymptomChecker = () => (
    <div className="flex flex-col h-[calc(100vh-80px)] md:h-screen md:max-h-[800px] bg-white rounded-2xl shadow-sm overflow-hidden">
      <div className="bg-healthBlue p-4 text-white">
        <h3 className="font-bold text-lg">AI Symptom Checker</h3>
        <p className="text-blue-100 text-xs">Describe what you are feeling</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {symptomChat.length === 0 && (
          <div className="text-center text-slate-400 mt-10">
            <MessageCircleIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Start by describing your symptoms.<br/>E.g., "I have a headache and fever."</p>
          </div>
        )}
        {symptomChat.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
              msg.role === 'user' 
                ? 'bg-healthBlue text-white rounded-tr-none' 
                : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
            }`}>
              {msg.text.split('\n').map((line, i) => (
                <p key={i} className="mb-1">{line}</p>
              ))}
            </div>
          </div>
        ))}
        {isTyping && (
           <div className="flex justify-start">
             <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm flex space-x-1">
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></div>
               <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></div>
             </div>
           </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-slate-100">
        <div className="flex gap-2">
          <input 
            type="text"
            className="flex-1 border border-slate-300 rounded-full px-4 py-2 focus:outline-none focus:border-healthBlue focus:ring-1 focus:ring-healthBlue"
            placeholder="Type your symptoms..."
            value={symptomInput}
            onChange={(e) => setSymptomInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSymptomSubmit()}
          />
          <button 
            onClick={handleSymptomSubmit}
            disabled={!symptomInput.trim() || isTyping}
            className="bg-healthBlue text-white p-2 rounded-full hover:bg-blue-600 disabled:opacity-50"
          >
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
        <p className="text-[10px] text-slate-400 text-center mt-2">
          Disclaimer: This is an AI assistant. Not a substitute for professional medical advice.
        </p>
      </div>
    </div>
  );

  const renderVitals = () => (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-slate-800">Vitals Tracker</h2>
      
      {/* Add New Vital */}
      <form onSubmit={handleAddVital} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 items-end">
        <div className="w-full md:w-1/3">
          <label className="block text-xs font-semibold text-slate-500 mb-1">Type</label>
          <select name="type" className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white">
            <option value="temperature">Temperature (°C)</option>
            <option value="heartRate">Heart Rate (bpm)</option>
            <option value="bloodSugar">Blood Sugar (mg/dL)</option>
            <option value="weight">Weight (kg)</option>
          </select>
        </div>
        <div className="w-full md:w-1/3">
          <label className="block text-xs font-semibold text-slate-500 mb-1">Value</label>
          <input name="value" type="number" step="0.1" className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. 36.5" required />
        </div>
        <button type="submit" className="w-full md:w-auto bg-accentGreen text-white p-2 rounded-lg font-semibold hover:bg-green-600 flex justify-center items-center gap-2">
          <PlusIcon className="w-4 h-4" /> Log
        </button>
      </form>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <VitalChart data={vitals} type="temperature" color="#EF4444" unit="°C" />
        <VitalChart data={vitals} type="heartRate" color="#EC4899" unit="bpm" />
        <VitalChart data={vitals} type="bloodSugar" color="#3A7AFE" unit="mg/dL" />
        <VitalChart data={vitals} type="weight" color="#10B981" unit="kg" />
      </div>
    </div>
  );

  const renderReminders = () => (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-slate-800">Medication Schedule</h2>
      
      <form onSubmit={handleAddMedication} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Medicine Name</label>
            <input name="name" type="text" className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. Panadol" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Dosage</label>
            <input name="dosage" type="text" className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. 1 tablet" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Time</label>
            <input name="time" type="time" className="w-full p-2 border border-slate-300 rounded-lg text-sm" required />
          </div>
        </div>
        <button type="submit" className="w-full bg-healthBlue text-white p-2 rounded-lg font-semibold hover:bg-blue-600 flex justify-center items-center gap-2">
          <PlusIcon className="w-4 h-4" /> Add Reminder
        </button>
      </form>

      <div className="space-y-3">
        {medications.length === 0 && <p className="text-slate-400 text-center py-8">No medications added yet.</p>}
        {medications.sort((a,b) => a.time.localeCompare(b.time)).map(med => (
          <div key={med.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${med.taken ? 'bg-green-100 text-green-600' : 'bg-blue-50 text-healthBlue'}`}>
                <PillIcon className="w-6 h-6" />
              </div>
              <div>
                <h4 className={`font-semibold ${med.taken ? 'line-through text-slate-400' : 'text-slate-800'}`}>{med.name}</h4>
                <p className="text-xs text-slate-500">{med.dosage} • {med.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
               <input 
                 type="checkbox" 
                 checked={med.taken} 
                 onChange={() => {
                   setMedications(meds => meds.map(m => m.id === med.id ? {...m, taken: !m.taken} : m));
                 }}
                 className="w-6 h-6 rounded text-healthBlue focus:ring-healthBlue border-slate-300" 
                />
               <button 
                onClick={() => setMedications(meds => meds.filter(m => m.id !== med.id))}
                className="p-2 text-slate-300 hover:text-red-500"
               >
                 <TrashIcon className="w-4 h-4" />
               </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderWellness = () => (
    <div className="space-y-6 pb-20">
      <div className="bg-accentGreen text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
        <LeafIcon className="w-32 h-32 absolute -right-6 -bottom-6 opacity-20" />
        <h2 className="text-2xl font-bold mb-2">Wellness Coach</h2>
        <p className="opacity-90">Ask me about diet, sleep, or stress management.</p>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
        <h3 className="font-semibold text-slate-700 mb-3">Ask for Advice</h3>
        <div className="flex gap-2 mb-4">
           {['Diet Plan', 'Better Sleep', 'Stress Relief'].map(tag => (
             <button 
              key={tag} 
              onClick={() => setWellnessTopic(tag)}
              className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full hover:bg-slate-200"
             >
               {tag}
             </button>
           ))}
        </div>
        <textarea 
          className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:outline-none focus:border-accentGreen focus:ring-1 focus:ring-accentGreen"
          rows={3}
          placeholder="e.g. Can you suggest a diet plan for a 30 year old?"
          value={wellnessTopic}
          onChange={(e) => setWellnessTopic(e.target.value)}
        />
        <button 
          onClick={handleWellnessSubmit}
          disabled={isWellnessLoading || !wellnessTopic.trim()}
          className="mt-3 w-full bg-accentGreen text-white py-2 rounded-lg font-semibold hover:bg-green-600 disabled:opacity-50"
        >
          {isWellnessLoading ? 'Analyzing...' : 'Get Recommendation'}
        </button>
      </div>

      {wellnessResponse && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 animate-fade-in">
           <h3 className="font-bold text-accentGreen mb-2 flex items-center gap-2">
             <LeafIcon className="w-5 h-5" /> Recommendation
           </h3>
           <div className="prose prose-sm text-slate-700">
             {wellnessResponse.split('\n').map((line, i) => <p key={i}>{line}</p>)}
           </div>
        </div>
      )}
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-slate-800">My Profile</h2>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-healthBlue rounded-full flex items-center justify-center text-white text-2xl font-bold">
            {profile.name.charAt(0)}
          </div>
          <div>
            <h3 className="font-bold text-lg">{profile.name}</h3>
            <p className="text-slate-500">{profile.gender}, {profile.age} years</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Full Name</label>
            <input 
              className="w-full border-b border-slate-200 py-2 focus:outline-none focus:border-healthBlue" 
              value={profile.name}
              onChange={(e) => setProfile({...profile, name: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Age</label>
              <input 
                type="number"
                className="w-full border-b border-slate-200 py-2 focus:outline-none focus:border-healthBlue" 
                value={profile.age}
                onChange={(e) => setProfile({...profile, age: parseInt(e.target.value) || 0})}
              />
            </div>
            <div>
               <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Gender</label>
               <select 
                 className="w-full border-b border-slate-200 py-2 focus:outline-none focus:border-healthBlue bg-transparent"
                 value={profile.gender}
                 onChange={(e) => setProfile({...profile, gender: e.target.value})}
               >
                 <option>Male</option>
                 <option>Female</option>
                 <option>Other</option>
               </select>
            </div>
          </div>

          <div>
             <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 text-red-500">Emergency Contact</label>
             <input 
               className="w-full border-b border-slate-200 py-2 focus:outline-none focus:border-red-400 placeholder-slate-300"
               placeholder="Contact Name"
               value={profile.emergencyContactName}
               onChange={(e) => setProfile({...profile, emergencyContactName: e.target.value})}
             />
             <input 
               className="w-full border-b border-slate-200 py-2 mt-2 focus:outline-none focus:border-red-400 placeholder-slate-300"
               placeholder="Phone Number"
               value={profile.emergencyContactPhone}
               onChange={(e) => setProfile({...profile, emergencyContactPhone: e.target.value})}
             />
          </div>
        </div>
      </div>
    </div>
  );

  // -- Main Layout --
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 font-sans">
      {renderNav()}
      
      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-screen">
        <div className="max-w-4xl mx-auto">
          {currentView === AppView.DASHBOARD && renderDashboard()}
          {currentView === AppView.SYMPTOM_CHECKER && renderSymptomChecker()}
          {currentView === AppView.VITALS && renderVitals()}
          {currentView === AppView.REMINDERS && renderReminders()}
          {currentView === AppView.WELLNESS && renderWellness()}
          {currentView === AppView.PROFILE && renderProfile()}
        </div>
      </main>
    </div>
  );
}

// Subcomponent for Navigation Buttons
const NavBtn = ({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col md:flex-row items-center md:space-x-3 p-2 md:px-4 md:py-3 rounded-xl transition-all ${
      active ? 'text-healthBlue md:bg-blue-50' : 'text-slate-400 hover:text-slate-600'
    }`}
  >
    <div className={`${active ? 'scale-110' : ''} transition-transform`}>{icon}</div>
    <span className={`text-[10px] md:text-sm font-medium ${active ? 'font-bold' : ''}`}>{label}</span>
  </button>
);

export default App;