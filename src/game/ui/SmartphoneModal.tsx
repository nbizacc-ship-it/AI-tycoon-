import React, { useState } from 'react';
import {
  GameState,
  FreelanceContract,
  ChatContact,
  CompanyPost,
  ReelItem,
  CompetitorCompany,
} from '../simulation/types';
import { soundManager } from '../sound/audio';
import { CompanyLogo } from './CompanyLogos';
import { AvatarGenerator } from './AvatarGenerator';
import {
  X,
  Wifi,
  Battery,
  Briefcase,
  Twitter,
  DollarSign,
  BookOpen,
  Clock,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Share2,
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  Sparkles,
  GitBranch,
  Star,
  Film,
  Building,
  User,
  ExternalLink,
} from 'lucide-react';

interface SmartphoneModalProps {
  gameState: GameState;
  onClose: () => void;
  onAcceptContract: (contract: FreelanceContract) => void;
  onSendChatMessage?: (contactId: string, text: string, replyText?: string, cash?: number, rep?: number, optionMsgId?: string) => void;
  onLikeReel?: (reelId: string) => void;
  onCommentReel?: (reelId: string, text: string) => void;
  onCreatePost?: (post: CompanyPost) => void;
  onReleaseOpenWeights?: (repoId: string) => void;
}

type PhoneApp = 'home' | 'messages' | 'contracts' | 'social' | 'github' | 'banking' | 'arxiv';

const ARXIV_PAPERS = [
  {
    id: 'arxiv_1',
    title: 'Attention Is All You Need',
    authors: 'Vaswani et al. (Google Brain)',
    date: 'Dec 2017',
    citations: '134,800',
    abstract: 'We propose the Transformer, a model architecture eschewing recurrence and instead relying entirely on an attention mechanism to draw global dependencies between input and output.',
  },
  {
    id: 'arxiv_2',
    title: 'Scaling Laws for Neural Language Models',
    authors: 'Kaplan, McCandlish et al. (OpenAI)',
    date: 'Jan 2020',
    citations: '4,200',
    abstract: 'We investigate empirical scaling laws for language model performance. Cross-entropy loss scales as a power-law with model size, dataset size, and the amount of compute used for training.',
  },
  {
    id: 'arxiv_3',
    title: 'Training Compute-Optimal Large Language Models (Chinchilla)',
    authors: 'Hoffmann et al. (DeepMind)',
    date: 'Mar 2022',
    citations: '3,800',
    abstract: 'We find that current large language models are significantly undertrained. For compute-optimal training, the model size and the number of training tokens should be scaled equally.',
  },
  {
    id: 'arxiv_4',
    title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness',
    authors: 'Dao et al. (Stanford)',
    date: 'May 2022',
    citations: '2,900',
    abstract: 'FlashAttention tiles computation across GPU SRAM and HBM to avoid memory bottlenecks, yielding a 2-4x wall-clock speedup for standard Transformer training.',
  },
  {
    id: 'arxiv_5',
    title: 'DeepSeek-R1: Incentivizing Reasoning in LLMs via Reinforcement Learning',
    authors: 'DeepSeek-AI',
    date: 'Jan 2025',
    citations: '1,420',
    abstract: 'We introduce DeepSeek-R1-Zero, which demonstrates that reasoning capabilities can be naturally incentivized via large-scale pure RL without supervised warm-up.',
  },
];

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  gameState,
  onClose,
  onAcceptContract,
  onSendChatMessage,
  onLikeReel,
  onCommentReel,
  onCreatePost,
  onReleaseOpenWeights,
}) => {
  const [activeApp, setActiveApp] = useState<PhoneApp>('home');

  // Messages State
  const [activeContactId, setActiveContactId] = useState<string>('contact_wife');
  const [typedMessage, setTypedMessage] = useState<string>('');
  const [answeredOptionIds, setAnsweredOptionIds] = useState<Record<string, boolean>>({});

  // Social Sub-Tabs
  const [socialTab, setSocialTab] = useState<'feed' | 'reels' | 'profile' | 'competitors'>('feed');
  const [selectedCompetitor, setSelectedCompetitor] = useState<CompetitorCompany | null>(null);
  const [reelCommentDrafts, setReelCommentDrafts] = useState<Record<string, string>>({});
  const [sharedReelId, setSharedReelId] = useState<string | null>(null);

  // Company Post Creator State
  const [isCreatingPost, setIsCreatingPost] = useState<boolean>(false);
  const [postTitle, setPostTitle] = useState<string>('');
  const [postContent, setPostContent] = useState<string>('');

  const contacts = gameState.chatContacts || [];
  const activeContact = contacts.find((c) => c.id === activeContactId) || contacts[0] || null;

  const persistedAnswered = gameState.answeredChatOptionIds || [];
  const handleSendOption = (msgId: string, option: any) => {
    if (!activeContact || persistedAnswered.includes(msgId) || answeredOptionIds[msgId]) return;
    soundManager.playClick();
    setAnsweredOptionIds((prev) => ({ ...prev, [msgId]: true }));
    if (onSendChatMessage) {
      onSendChatMessage(
        activeContact.id,
        option.replyText,
        option.nextContactReply,
        option.cashEffect,
        option.reputationEffect,
        msgId
      );
    }
  };

  const handleSendCustomMessage = () => {
    if (!activeContact || !typedMessage.trim() || !onSendChatMessage) return;
    soundManager.playClick();
    const reply = activeContact.id === 'contact_wife'
      ? 'Sounds like huge progress! So proud of how hard you’re working on this ❤️'
      : activeContact.id === 'contact_investor'
      ? 'Thanks for the update. Let’s keep pushing on model throughput metrics.'
      : 'Acknowledged! Running tests on cluster now.';
    onSendChatMessage(activeContact.id, typedMessage.trim(), reply);
    setTypedMessage('');
  };

  const handlePublishCompanyStory = () => {
    if (!postTitle.trim() || !postContent.trim() || !onCreatePost) return;
    soundManager.playSuccess();
    const newPost: CompanyPost = {
      id: `post_${Date.now()}`,
      date: gameState.currentDate,
      title: postTitle.trim(),
      content: postContent.trim(),
      likes: Math.round(120 + gameState.brandAwareness * 18),
      shares: Math.round(30 + gameState.brandAwareness * 4),
      comments: [
        {
          id: `c_${Date.now()}_1`,
          author: 'AI_Researcher_Alex',
          handle: '@alex_ml',
          text: 'Huge milestone! Love seeing the open-source benchmarks.',
          sentiment: 'positive',
        },
        {
          id: `c_${Date.now()}_2`,
          author: 'SiliconValleyWatcher',
          handle: '@sv_watch',
          text: 'This is shaking up the frontier AI leaderboard!',
          sentiment: 'excited',
        },
      ],
    };
    onCreatePost(newPost);
    setPostTitle('');
    setPostContent('');
    setIsCreatingPost(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-0 sm:p-4">
      {/* Sleek Titanium iPhone Device Frame (full-screen native on phones) */}
      <div className="relative w-full h-[100dvh] sm:max-w-[430px] sm:h-[92vh] sm:max-h-[860px] rounded-none sm:rounded-[52px] bg-slate-950 p-2 sm:p-3 pt-safe pb-safe shadow-2xl sm:ring-1 sm:ring-slate-700/80 border-0 sm:border-4 sm:border-slate-800 flex flex-col overflow-hidden select-none">
        {/* Titanium Glass Edge Accent */}
        <div className="hidden sm:block absolute inset-0 rounded-[48px] pointer-events-none ring-1 ring-white/10" />

        {/* Dynamic Island & Status Bar */}
        <div className="relative z-30 pt-2 px-6 flex items-center justify-between text-xs text-white shrink-0">
          <span className="font-semibold text-xs tracking-tight">9:41</span>

          {/* Interactive Dynamic Island */}
          <div className="px-3.5 py-1 rounded-full bg-black border border-slate-800 flex items-center gap-2 shadow-inner">
            {gameState.activeTrainingJob ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-[10px] font-mono text-cyan-300">
                  {gameState.activeTrainingJob.pipeline
                    ? `${gameState.activeTrainingJob.pipeline.currentPhase === 'data_tokenization' ? 'TOK' : gameState.activeTrainingJob.pipeline.currentPhase.toUpperCase()} · `
                    : ''}
                  {gameState.activeTrainingJob.modelName}: {gameState.activeTrainingJob.currentLoss}L
                </span>
              </>
            ) : (
              <span className="text-[10px] font-mono text-slate-400">FoundryOS 18</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-slate-300">
            <span className="text-[10px] font-mono">5G</span>
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4 text-emerald-400" />
          </div>
        </div>

        {/* Screen Header Bar */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {activeApp !== 'home' ? (
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('home');
                }}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
              >
                ‹ Apps
              </button>
            ) : (
              <span className="text-xs font-bold text-slate-400">Founder's Phone</span>
            )}
            <h2 className="text-sm font-bold text-white capitalize">
              {activeApp === 'home'
                ? ''
                : activeApp === 'messages'
                ? 'iMessage'
                : activeApp === 'social'
                ? 'DevPulse & Reels'
                : activeApp === 'github'
                ? 'GitHub'
                : activeApp === 'contracts'
                ? 'GigByte'
                : activeApp === 'banking'
                ? 'SVB Mobile'
                : 'arXiv Reader'}
            </h2>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="text-slate-200 hover:text-white px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-800/80 hover:bg-slate-700 transition-colors cursor-pointer text-xs font-semibold"
          >
            Close
          </button>
        </div>

        {/* APP 1: HOME SCREEN (APP GRID) */}
        {activeApp === 'home' && (
          <div className="flex-1 p-6 flex flex-col justify-between">
            <div className="grid grid-cols-4 gap-4 pt-4">
              {/* Messages */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('messages');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <MessageCircle className="w-7 h-7" />
                  {gameState.chatContacts.some((c) => c.unread) && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-black" />
                  )}
                </div>
                <span className="text-[11px] text-slate-200 font-medium">Messages</span>
              </button>

              {/* GigByte Contracts */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('contracts');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <Briefcase className="w-7 h-7" />
                </div>
                <span className="text-[11px] text-slate-200 font-medium">GigByte</span>
              </button>

              {/* DevPulse & Reels */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('social');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 via-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <Film className="w-7 h-7" />
                </div>
                <span className="text-[11px] text-slate-200 font-medium">DevPulse</span>
              </button>

              {/* GitHub */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('github');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 border border-slate-700 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <GitBranch className="w-7 h-7 text-cyan-400" />
                </div>
                <span className="text-[11px] text-slate-200 font-medium">GitHub</span>
              </button>

              {/* SVB Mobile */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('banking');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-700 to-cyan-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <DollarSign className="w-7 h-7" />
                </div>
                <span className="text-[11px] text-slate-200 font-medium">SVB Bank</span>
              </button>

              {/* arXiv AI Reader */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setActiveApp('arxiv');
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-700 to-red-800 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
                  <BookOpen className="w-7 h-7" />
                </div>
                <span className="text-[11px] text-slate-200 font-medium">arXiv</span>
              </button>
            </div>

            {/* Bottom Dock */}
            <div className="p-3 rounded-[32px] bg-slate-900/95 border border-slate-800 flex items-center justify-around">
              <button onClick={() => setActiveApp('messages')} className="p-2 text-emerald-400 cursor-pointer">
                <MessageCircle className="w-6 h-6" />
              </button>
              <button onClick={() => setActiveApp('contracts')} className="p-2 text-indigo-400 cursor-pointer">
                <Briefcase className="w-6 h-6" />
              </button>
              <button onClick={() => setActiveApp('social')} className="p-2 text-pink-400 cursor-pointer">
                <Film className="w-6 h-6" />
              </button>
              <button onClick={() => setActiveApp('banking')} className="p-2 text-cyan-400 cursor-pointer">
                <DollarSign className="w-6 h-6" />
              </button>
            </div>
          </div>
        )}

        {/* APP 2: MESSAGES (INTERACTIVE CHAT WITH WIFE, VC, RESEARCH HEAD) */}
        {activeApp === 'messages' && activeContact && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Contacts Switcher Ribbon */}
            <div className="px-3 py-2 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar bg-slate-950/60 shrink-0">
              {contacts.map((contact) => (
                <button
                  key={contact.id}
                  onClick={() => {
                    soundManager.playClick();
                    setActiveContactId(contact.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                    contact.id === activeContact.id
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
                  }`}
                >
                  <AvatarGenerator seed={contact.avatarSeed} size={20} />
                  <span>{contact.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            {/* Active Contact Header */}
            <div className="px-4 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-2.5">
                <AvatarGenerator seed={activeContact.avatarSeed} size={32} />
                <div>
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span>{activeContact.name}</span>
                    <span className="text-[10px] text-cyan-400 font-normal">({activeContact.relation})</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">● {activeContact.status}</span>
                </div>
              </div>
            </div>

            {/* Chat Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950">
              {(activeContact.messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700/80'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5 px-1">{msg.timestamp}</span>

                  {/* Reply Options if contact asks a prompt (AT-14 persisted check) */}
                  {msg.options && msg.options.length > 0 && !answeredOptionIds[msg.id] && !persistedAnswered.includes(msg.id) && (
                    <div className="mt-2 space-y-1.5 w-full">
                      {msg.options.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => handleSendOption(msg.id, opt)}
                          className="w-full text-left p-2 rounded-xl bg-slate-900 hover:bg-emerald-950/60 border border-slate-700 hover:border-emerald-500/70 text-[11px] font-medium text-emerald-300 transition-all cursor-pointer flex items-center justify-between"
                        >
                          <span>💬 {opt.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Text Input Bar */}
            <div className="p-2.5 border-t border-slate-800 bg-slate-900/90 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={typedMessage}
                onChange={(e) => setTypedMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendCustomMessage()}
                placeholder={`iMessage ${activeContact.name.split(' ')[0]}...`}
                className="flex-1 px-3 py-1.5 rounded-full bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleSendCustomMessage}
                className="p-2 rounded-full bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* APP 3: GIGBYTE CONTRACTS */}
        {activeApp === 'contracts' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {gameState.activeContract && (
              <div className="p-4 rounded-2xl bg-indigo-950/70 border border-indigo-500/60 shadow-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">Active: {gameState.activeContract.title}</span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    +${gameState.activeContract.payment.toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">Client: {gameState.activeContract.client}</div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-700">
                  <div
                    className="bg-indigo-500 h-full transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((gameState.activeContract.durationDays - gameState.activeContract.daysRemaining) /
                          gameState.activeContract.durationDays) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>Advancing calendar...</span>
                  <span>{gameState.activeContract.daysRemaining} days remaining</span>
                </div>
              </div>
            )}

            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Verified Client Contracts ({gameState.freelanceContracts.length})
            </div>

            {gameState.freelanceContracts.map((contract) => (
              <div
                key={contract.id}
                className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg ${contract.clientLogoBg} flex items-center justify-center text-white text-xs font-bold`}>
                      {contract.clientInitial}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">{contract.title}</h4>
                      <span className="text-[10px] text-slate-400 font-mono">{contract.client}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold font-mono text-emerald-400">
                    +${contract.payment.toLocaleString()}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">{contract.description}</p>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                    <span>⏱ {contract.durationDays} days</span>
                    <span>⭐ +{contract.reputationGain} Rep</span>
                  </div>

                  <button
                    disabled={!!gameState.activeContract}
                    onClick={() => {
                      soundManager.playSuccess();
                      onAcceptContract(contract);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      gameState.activeContract
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer'
                    }`}
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* APP 4: DEVPULSE & REELS & COMPANY PROFILE */}
        {activeApp === 'social' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Social Header Sub-Tabs */}
            <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-around text-xs font-semibold bg-slate-950 shrink-0">
              <button
                onClick={() => setSocialTab('feed')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  socialTab === 'feed' ? 'bg-slate-800 text-white' : 'text-slate-400'
                }`}
              >
                Tech Feed
              </button>
              <button
                onClick={() => setSocialTab('reels')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                  socialTab === 'reels' ? 'bg-pink-600 text-white' : 'text-pink-400'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Reels</span>
              </button>
              <button
                onClick={() => setSocialTab('profile')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  socialTab === 'profile' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400'
                }`}
              >
                @{gameState.companyName.split(' ')[0]}
              </button>
              <button
                onClick={() => setSocialTab('competitors')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  socialTab === 'competitors' ? 'bg-slate-800 text-amber-400' : 'text-slate-400'
                }`}
              >
                Rivals
              </button>
            </div>

            {/* TAB: REELS (VERTICAL SHORT VIDEO FEED) */}
            {socialTab === 'reels' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950">
                {gameState.reelsFeed.map((reel, rIdx) => (
                  <div
                    key={reel.id}
                    className="rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 shadow-xl flex flex-col"
                  >
                    {/* Simulated vertical video player box */}
                    <div className={`h-64 bg-gradient-to-br ${reel.videoGradient} p-4 flex flex-col justify-between relative`}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-black/75 text-slate-200 text-[10px] font-mono">
                          🎵 {reel.audioTrack}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                          LIVE REEL
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-sm font-bold text-white drop-shadow">{reel.title}</div>
                        <p className="text-[11px] text-slate-200 drop-shadow line-clamp-2">{reel.caption}</p>
                        <span className="text-[10px] font-mono text-cyan-300">{reel.tag}</span>
                      </div>
                    </div>

                    {/* Reel Action Bar */}
                    <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs">
                      <button
                        onClick={() => onLikeReel && onLikeReel(reel.id)}
                        className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                          reel.userLiked ? 'text-rose-500 font-bold' : 'text-slate-400 hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${reel.userLiked ? 'fill-current' : ''}`} />
                        <span>{reel.likes.toLocaleString()}</span>
                      </button>

                      <span className="text-slate-400 flex items-center gap-1">
                        <MessageCircle className="w-4 h-4" />
                        <span>{reel.comments.length} comments</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setSharedReelId(reel.id);
                          window.setTimeout(() => setSharedReelId((curr) => (curr === reel.id ? null : curr)), 1800);
                        }}
                        className="text-slate-400 hover:text-white cursor-pointer flex items-center gap-1"
                      >
                        {sharedReelId === reel.id ? (
                          <span className="text-[10px] text-emerald-400 font-semibold">Link copied!</span>
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Comments preview */}
                    <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2">
                      {reel.comments.map((cm) => (
                        <div key={cm.id} className="text-[11px]">
                          <span className="font-bold text-slate-200 mr-1.5">{cm.handle}:</span>
                          <span className="text-slate-400">{cm.text}</span>
                        </div>
                      ))}

                      {/* Comment Input */}
                      <div className="pt-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={reelCommentDrafts[reel.id] || ''}
                          onChange={(e) =>
                            setReelCommentDrafts((prev) => ({ ...prev, [reel.id]: e.target.value }))
                          }
                          placeholder="Add public comment..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-white focus:outline-none focus:border-pink-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const draft = (reelCommentDrafts[reel.id] || '').trim();
                            if (draft && onCommentReel) {
                              onCommentReel(reel.id, draft);
                              setReelCommentDrafts((prev) => ({ ...prev, [reel.id]: '' }));
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: TECH FEED */}
            {socialTab === 'feed' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950">
                {gameState.socialFeed.map((item) => (
                  <div key={item.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full ${item.avatarBg} flex items-center justify-center text-white text-xs font-bold`}>
                        {item.avatarLetter}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1">
                          <span>{item.author}</span>
                          {item.verified && <span className="text-[10px] text-sky-400">✓</span>}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{item.handle}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">{item.content}</p>

                    <div className="flex items-center gap-4 text-xs font-mono text-slate-500 pt-1">
                      <span>❤️ {item.likes.toLocaleString()}</span>
                      <span>🔁 {item.retweets.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-600">
                        {item.date.month}/{item.date.day}/{item.date.year}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: COMPANY PROFILE (@ApexAI) */}
            {socialTab === 'profile' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950">
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xl">
                      {gameState.companyName.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 uppercase font-mono">Followers</div>
                      <div className="text-base font-bold text-cyan-400 font-mono">
                        {(gameState.brandAwareness * 1420 + 500).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1">
                      <span>{gameState.companyName}</span>
                      <span className="text-cyan-400 text-xs">✓</span>
                    </h3>
                    <div className="text-xs text-slate-400 font-mono">@{gameState.companyName.toLowerCase().replace(/\s+/g, '')}</div>
                    <p className="text-xs text-slate-300 mt-1">
                      Building next-generation open foundation models. {gameState.trainedModels.length} models shipped to date.
                    </p>
                  </div>

                  <button
                    onClick={() => setIsCreatingPost(true)}
                    className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Post Story / Model Announcement</span>
                  </button>
                </div>

                {/* Post Creator Modal within Profile */}
                {isCreatingPost && (
                  <div className="p-4 rounded-xl bg-slate-900 border border-cyan-500/60 space-y-3">
                    <h4 className="text-xs font-bold text-cyan-300 uppercase">New Company Announcement</h4>
                    <input
                      type="text"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Title: e.g. Open Weights Release: Apex-Omni-7B"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none"
                    />
                    <textarea
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      placeholder="Share your model benchmark scores, loss curves, and HuggingFace links..."
                      rows={3}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handlePublishCompanyStory}
                        className="flex-1 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Publish Post
                      </button>
                      <button
                        onClick={() => setIsCreatingPost(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Company Post History */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Company Posts</div>
                  {gameState.companyPosts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No posts published yet. Share a milestone or model release with your community!
                    </div>
                  ) : (
                    gameState.companyPosts.map((post) => (
                      <div key={post.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                        <h4 className="text-xs font-bold text-white">{post.title}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{post.content}</p>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500 pt-1">
                          <span>❤️ {post.likes}</span>
                          <span>🔁 {post.shares}</span>
                          <span>💬 {post.comments.length}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB: COMPETITOR PROFILES */}
            {socialTab === 'competitors' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950">
                {selectedCompetitor ? (
                  <div className="space-y-4">
                    <button
                      onClick={() => setSelectedCompetitor(null)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      ‹ All Competitors
                    </button>
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-3">
                        <CompanyLogo name={selectedCompetitor.logoKey} size={40} />
                        <div>
                          <h3 className="text-base font-bold text-white">{selectedCompetitor.name}</h3>
                          <span className="text-xs text-slate-400">{selectedCompetitor.founder}</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300">{selectedCompetitor.bio}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2">
                        <div className="p-2 rounded bg-slate-950">
                          <span className="text-slate-500">Latest Model:</span>
                          <div className="text-cyan-300 font-bold">{selectedCompetitor.latestModelName}</div>
                        </div>
                        <div className="p-2 rounded bg-slate-950">
                          <span className="text-slate-500">Benchmark Score:</span>
                          <div className="text-amber-300 font-bold">{selectedCompetitor.latestModelScore}/100</div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-400 uppercase">Recent Posts & Releases</div>
                      {selectedCompetitor.posts.map((cp) => (
                        <div key={cp.id} className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs space-y-1">
                          <p className="text-slate-200">{cp.content}</p>
                          <div className="text-[10px] font-mono text-slate-500 flex justify-between">
                            <span>{cp.date}</span>
                            <span>❤️ {cp.likes.toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  gameState.competitors.map((comp) => (
                    <div
                      key={comp.id}
                      onClick={() => setSelectedCompetitor(comp)}
                      className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <CompanyLogo name={comp.logoKey} size={32} />
                        <div>
                          <div className="text-xs font-bold text-white">{comp.name}</div>
                          <span className="text-[10px] text-slate-400 font-mono">{comp.latestModelName}</span>
                        </div>
                      </div>
                      <span className="text-xs font-bold font-mono text-cyan-400">
                        {comp.latestModelScore}/100
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* APP 5: GITHUB APP */}
        {activeApp === 'github' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Company Repositories ({gameState.githubRepos.length})
              </span>
            </div>

            {gameState.githubRepos.map((repo) => (
              <div key={repo.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1.5 cursor-pointer">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>{repo.name}</span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-1">{repo.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 pt-1">
                  <span className="flex items-center gap-1 text-amber-300">
                    <Star className="w-3 h-3 fill-current" /> {repo.stars.toLocaleString()}
                  </span>
                  <span>{repo.commitsCount} commits</span>
                  <span>{repo.license}</span>
                </div>

                {/* Open-weights release action */}
                {gameState.trainedModels.length > 0 && (
                  <button
                    disabled={!!repo.isOpenSource || !!repo.isOpenWeights}
                    onClick={() => onReleaseOpenWeights && onReleaseOpenWeights(repo.id)}
                    className={`w-full mt-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 ${
                      repo.isOpenSource || repo.isOpenWeights
                        ? 'bg-slate-800 text-emerald-400 border border-emerald-500/30 cursor-default'
                        : 'bg-emerald-600/90 hover:bg-emerald-500 text-white cursor-pointer'
                    }`}
                  >
                    <span>
                      {repo.isOpenSource || repo.isOpenWeights
                        ? 'Weights Open-Sourced ✓'
                        : 'Release Latest Model Weights to GitHub'}
                    </span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* APP 6: SVB BANKING */}
        {activeApp === 'banking' && (
          <div className="flex-1 p-4 space-y-4 overflow-y-auto">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 border border-cyan-400/40 shadow-xl space-y-3">
              <div className="flex items-center justify-between text-xs text-cyan-200">
                <span>Operating Checking</span>
                <span className="font-mono">SVB ···4921</span>
              </div>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {gameState.infiniteCash ? '$∞ Unlimited' : `$${gameState.cash.toLocaleString()}`}
              </div>
              <div className="flex justify-between text-xs font-mono text-slate-300 pt-1 border-t border-white/10">
                <span>Monthly Burn: ${gameState.monthlyExpenseEst.toLocaleString()}</span>
                <span>Monthly Rev: ${gameState.monthlyRevenueEst.toLocaleString()}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-slate-300">Company Formation Progress:</span>
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${gameState.milestones.firstFreelanceDone ? 'text-emerald-400' : 'text-slate-600'}`} />
                  <span className={gameState.milestones.firstFreelanceDone ? 'text-slate-200' : 'text-slate-500'}>
                    First Client Contract Completed
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${gameState.milestones.companyIncorporated ? 'text-emerald-400' : 'text-slate-600'}`} />
                  <span className={gameState.milestones.companyIncorporated ? 'text-slate-200' : 'text-slate-500'}>
                    Official Delaware C-Corp Incorporation
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${gameState.milestones.firstResearchDone ? 'text-emerald-400' : 'text-slate-600'}`} />
                  <span className={gameState.milestones.firstResearchDone ? 'text-slate-200' : 'text-slate-500'}>
                    First Foundational Research Publication
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* APP 7: ARXIV READER */}
        {activeApp === 'arxiv' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
              Latest Preprints in Computer Science (cs.CL & cs.LG)
            </span>
            {ARXIV_PAPERS.map((paper) => (
              <div key={paper.id} className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                <div className="flex justify-between items-start">
                  <h4 className="text-xs font-bold text-white hover:text-cyan-400 transition-colors">{paper.title}</h4>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-2">{paper.date}</span>
                </div>
                <div className="text-[10px] text-indigo-400 font-mono">{paper.authors}</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{paper.abstract}</p>
                <div className="text-[10px] font-mono text-emerald-400 pt-0.5">Cited by: {paper.citations} research papers</div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Gesture Bar */}
        <div
          onClick={() => {
            soundManager.playClick();
            setActiveApp('home');
          }}
          className="py-2 flex items-center justify-center cursor-pointer shrink-0"
        >
          <div className="w-32 h-1 bg-slate-600 hover:bg-slate-400 rounded-full transition-colors" />
        </div>
      </div>
    </div>
  );
};
