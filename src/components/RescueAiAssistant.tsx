import React, { useState } from 'react';
import {
  Bot,
  CheckCircle,
  Clock,
  Globe,
  Hospital as HospitalIcon,
  MapPin,
  Send,
  ShieldAlert,
  Users,
  WifiOff,
} from 'lucide-react';
import { useRescue } from '../context/RescueContext';
import type { SupportedLanguage } from '../types/rescue';

const SAMPLE_PROMPTS: Array<{ label: string; lang: SupportedLanguage; text: string }> = [
  {
    label: 'Flooded Village (English)',
    lang: 'en',
    text: 'We are five people trapped in a flooded village near Kukatpally. We need food, drinking water, and medicine.',
  },
  {
    label: 'Telugu Emergency (తెలుగు)',
    lang: 'te',
    text: 'వరద వల్ల మా ఐదు మంది కుటుంబం చిక్కుకుపోయింది. మాకు ఆహారం, తాగునీరు మరియు మందు కావాలి.',
  },
  {
    label: 'Hindi Emergency (हिन्दी)',
    lang: 'hi',
    text: 'बाढ़ में हमारे पांच लोगों का परिवार फंस गया है। हमें खाना, पानी और दवा चाहिए।',
  },
  {
    label: 'Malay Emergency (Bahasa)',
    lang: 'ms',
    text: 'Kami lima orang terperangkap banjir. Kami perlukan makanan, air bersih dan ubat.',
  },
];

export const RescueAiAssistant: React.FC = () => {
  const { assistantMessages, sendAssistantPrompt, offlineMode, sosRequests, setActiveTab } = useRescue();
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    await sendAssistantPrompt(text, language);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Conversational Column */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-[680px] overflow-hidden">
        {/* Header */}
        <div className="bg-navy-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center shadow">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm sm:text-base">RESCUE AI – Your Emergency Assistance Companion</h2>
              <p className="text-xs text-slate-300">
                Multilingual intake • Offline IndexedDB support • Verified safety guidance • Never falsely claims dispatch
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-sky-300" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-navy-800 border border-slate-600 text-xs font-semibold rounded-lg px-2.5 py-1.5 text-white"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="ms">Bahasa Melayu</option>
            </select>
          </div>
        </div>

        {/* Offline status notice */}
        {offlineMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center gap-2 font-semibold">
            <WifiOff className="w-4 h-4 text-amber-700" />
            Offline Mode Active: Requests you send here are saved locally in IndexedDB and relayed when connected.
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
          {assistantMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-navy-900 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[11px] opacity-75">
                  <span className="font-bold">
                    {msg.sender === 'user' ? 'Affected Citizen / Family' : 'RESCUE AI Companion'}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <p className="leading-relaxed">{msg.text}</p>

                {/* Structured Extraction Card */}
                {msg.extractedRecord && (
                  <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-2.5 text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <span className="font-mono-code font-bold text-navy-900">
                        Request ID: {msg.extractedRecord.requestId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          msg.extractedRecord.priority === 'CRITICAL'
                            ? 'bg-red-600 text-white'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        Priority: {msg.extractedRecord.priority}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-navy-700" />
                        <span><b>People:</b> {msg.extractedRecord.peopleCount}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-600" />
                        <span><b>Location:</b> {msg.extractedRecord.locationStatus}</span>
                      </div>
                      <div className="col-span-full">
                        <b>Requested Supplies:</b>{' '}
                        {msg.extractedRecord.supplies.map((s) => (
                          <span
                            key={s}
                            className="inline-block bg-navy-900/10 text-navy-900 font-semibold px-2 py-0.5 rounded mr-1 uppercase text-[10px]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      <div className="col-span-full">
                        <b>Communication Status:</b> {msg.extractedRecord.communicationStatus}
                      </div>
                      <div className="col-span-full flex items-center gap-1.5 text-amber-800 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Request Tracking: {msg.extractedRecord.trackingStatus} (Honest status — awaiting responder)</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="bg-white p-2 rounded-lg border border-slate-200">
                        <div className="text-[10px] font-bold text-purple-700 uppercase">Nearby NGO</div>
                        <div className="font-semibold">{msg.extractedRecord.recommendedNgo}</div>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-200">
                        <div className="text-[10px] font-bold text-blue-700 uppercase flex items-center gap-1">
                          <HospitalIcon className="w-3 h-3" /> Hospital
                        </div>
                        <div className="font-semibold">{msg.extractedRecord.recommendedHospital}</div>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-200">
                        <div className="text-[10px] font-bold text-teal-700 uppercase">Available Shelter</div>
                        <div className="font-semibold">{msg.extractedRecord.recommendedShelter}</div>
                      </div>
                    </div>

                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                      <div className="font-bold text-emerald-900 mb-1 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Verified Emergency Safety Guidance
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-emerald-900">
                        {msg.extractedRecord.safetyGuidance.map((tip) => (
                          <li key={tip}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Prompts + Input */}
        <div className="border-t border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => {
                  setLanguage(sp.lang);
                  setInput(sp.text);
                }}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-navy-900 transition"
              >
                {sp.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your emergency in simple words (e.g. We are 5 people trapped in a flooded village...)"
              className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 transition"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Live Tracking & How to Request Help */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-navy-900 text-sm">How RESCUE AI Protects Truthfulness</h3>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Never claims help is dispatched until a responder or NGO explicitly accepts the request.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Works offline via IndexedDB queue & volunteer device mesh relay when cellular networks fail.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Recommends shelters only after checking real-time bed capacity and accessibility.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-navy-900 text-sm">Live Request Tracking</h3>
            <button
              onClick={() => setActiveTab('Emergency SOS')}
              className="text-xs font-bold text-red-600 hover:underline"
            >
              View All ({sosRequests.length})
            </button>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {sosRequests.slice(0, 6).map((s) => (
              <div key={s.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code font-bold text-navy-900">{s.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.status === 'RESPONDER_ACCEPTED' || s.status === 'DISPATCHED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : s.status === 'DELIVERED'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {s.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="font-semibold text-slate-800">{s.title}</div>
                <div className="text-[11px] text-slate-500">{s.communicationStatus}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
