import { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore.js';

const PIN = '1648';

export default function Settings() {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('nevis-pin') === PIN);
  const [activeTab, setActiveTab] = useState('prompts');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [promptName, setPromptName] = useState('');
  const [promptContent, setPromptContent] = useState('');
  const {
    promptCategories,
    fetchPrompts,
    addSubPrompt,
    deleteSubPrompt
  } = useAppStore();

  useEffect(() => {
    if (unlocked) {
      fetchPrompts();
    }
  }, [unlocked, fetchPrompts]);

  const handleUnlock = (event) => {
    event.preventDefault();
    if (pin === PIN) {
      sessionStorage.setItem('nevis-pin', PIN);
      setUnlocked(true);
    }
  };

  const handleAddPrompt = async (event) => {
    event.preventDefault();
    if (!selectedCategory || !promptName || !promptContent) return;
    await addSubPrompt(selectedCategory, {
      id: `${Date.now()}`,
      name: promptName,
      content: promptContent
    });
    setPromptName('');
    setPromptContent('');
  };

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-900">
        <form className="card w-full max-w-md space-y-4" onSubmit={handleUnlock}>
          <p className="text-sm text-slate-500">Enter clinician PIN to manage prompts.</p>
          <input
            className="input-field"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            placeholder="4-digit PIN"
            maxLength={4}
          />
          <button className="btn-primary" type="submit">
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-500">Manage prompt library and general preferences.</p>
      </header>

      <div className="flex gap-3">
        <button
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            activeTab === 'prompts' ? 'bg-brand text-white' : 'bg-slate-200'
          }`}
          type="button"
          onClick={() => setActiveTab('prompts')}
        >
          Prompt Management
        </button>
        <button
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            activeTab === 'general' ? 'bg-brand text-white' : 'bg-slate-200'
          }`}
          type="button"
          onClick={() => setActiveTab('general')}
        >
          General Settings
        </button>
      </div>

      {activeTab === 'prompts' && (
        <section className="space-y-6">
          <form className="card space-y-3" onSubmit={handleAddPrompt}>
            <p className="font-semibold">Add New Sub-Prompt</p>
            <select
              className="input-field"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
            >
              <option value="">Select Category</option>
              {promptCategories.map((category) => (
                <option key={category.category} value={category.category}>
                  {category.category}
                </option>
              ))}
            </select>
            <input
              className="input-field"
              placeholder="Prompt name"
              value={promptName}
              onChange={(event) => setPromptName(event.target.value)}
            />
            <textarea
              className="input-field"
              placeholder="Prompt instructions"
              value={promptContent}
              onChange={(event) => setPromptContent(event.target.value)}
            />
            <button className="btn-primary" type="submit">
              Save Prompt
            </button>
          </form>

          {promptCategories.map((category) => (
            <article key={category.category} className="card space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">{category.category}</p>
                  <p className="text-sm text-slate-500">{category.description}</p>
                </div>
              </div>
              <div className="space-y-3">
                {category.subPrompts.map((prompt) => (
                  <div key={prompt.id} className="rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{prompt.name}</p>
                      <button
                        className="text-xs text-red-500"
                        type="button"
                        onClick={() => deleteSubPrompt(category.category, prompt.id)}
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-slate-500">{prompt.content}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}

      {activeTab === 'general' && (
        <section className="card">
          <p className="font-semibold">General Settings</p>
          <p className="text-sm text-slate-500">Coming soon.</p>
        </section>
      )}
    </div>
  );
}
