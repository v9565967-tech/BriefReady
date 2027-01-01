import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Loader2,
  Save,
  Info,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import FreelancerLayout from '../components/FreelancerLayout';
import StatusBadge from '../components/StatusBadge';

const REQUIREMENT_SECTIONS = [
  {
    key: 'confirmed',
    title: '1. Confirmed Requirements',
    subtitle: 'Clearly specified by the client. Toggle completion independently.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    key: 'unclear',
    title: '2. Unclear Requirements',
    subtitle: 'Mentioned in the brief but needs clarification before building.',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    key: 'missing',
    title: '3. Missing Requirements',
    subtitle: 'Important scope items not provided by the client.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
];

export default function RequirementReviewPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newReqText, setNewReqText] = useState({ confirmed: '', unclear: '', missing: '' });
  const [newDeliverable, setNewDeliverable] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [editingItem, setEditingItem] = useState(null); // { type, id, text, answer }
  const [notes, setNotes] = useState('');
  const toast = useToast();

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
      setNotes(res.data.project.projectNotes || '');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load checklist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  // --- Requirements CRUD ---
  const handleAddRequirement = async (category) => {
    const description = newReqText[category].trim();
    if (!description) return;
    try {
      const res = await api.post(`/projects/${id}/requirements`, {
        category,
        description,
        completed: false,
      });
      setProject((prev) => ({
        ...prev,
        freelancerEditedRequirements: res.data.freelancerEditedRequirements,
      }));
      setNewReqText((prev) => ({ ...prev, [category]: '' }));
      toast.success('Requirement added.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add requirement.');
    }
  };

  const handleToggleRequirement = async (item) => {
    try {
      const res = await api.patch(`/projects/${id}/requirements/${item._id}`, {
        completed: !item.completed,
      });
      setProject((prev) => ({
        ...prev,
        freelancerEditedRequirements: res.data.freelancerEditedRequirements,
      }));
    } catch (err) {
      toast.error('Failed to update completion status.');
    }
  };

  const handleDeleteRequirement = async (itemId) => {
    try {
      const res = await api.delete(`/projects/${id}/requirements/${itemId}`);
      setProject((prev) => ({
        ...prev,
        freelancerEditedRequirements: res.data.freelancerEditedRequirements,
      }));
      toast.success('Requirement removed.');
    } catch (err) {
      toast.error('Failed to delete requirement.');
    }
  };

  // --- Deliverables CRUD ---
  const handleAddDeliverable = async () => {
    if (!newDeliverable.trim()) return;
    try {
      const res = await api.post(`/projects/${id}/deliverables`, {
        description: newDeliverable.trim(),
        completed: false,
      });
      setProject((prev) => ({ ...prev, deliverables: res.data.deliverables }));
      setNewDeliverable('');
      toast.success('Deliverable added.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add deliverable.');
    }
  };

  const handleToggleDeliverable = async (item) => {
    try {
      const res = await api.patch(`/projects/${id}/deliverables/${item._id}`, {
        completed: !item.completed,
      });
      setProject((prev) => ({ ...prev, deliverables: res.data.deliverables }));
    } catch {
      toast.error('Failed to update deliverable.');
    }
  };

  const handleDeleteDeliverable = async (itemId) => {
    try {
      const res = await api.delete(`/projects/${id}/deliverables/${itemId}`);
      setProject((prev) => ({ ...prev, deliverables: res.data.deliverables }));
      toast.success('Deliverable removed.');
    } catch {
      toast.error('Failed to delete deliverable.');
    }
  };

  // --- Clarification Questions CRUD ---
  const handleAddQuestion = async () => {
    if (!newQuestion.trim()) return;
    try {
      const res = await api.post(`/projects/${id}/questions`, {
        question: newQuestion.trim(),
        answer: '',
        completed: false,
      });
      setProject((prev) => ({ ...prev, clarificationQuestions: res.data.clarificationQuestions }));
      setNewQuestion('');
      toast.success('Clarification question added.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add question.');
    }
  };

  const handleToggleQuestion = async (item) => {
    try {
      const res = await api.patch(`/projects/${id}/questions/${item._id}`, {
        completed: !item.completed,
      });
      setProject((prev) => ({ ...prev, clarificationQuestions: res.data.clarificationQuestions }));
    } catch {
      toast.error('Failed to update question.');
    }
  };

  const handleDeleteQuestion = async (itemId) => {
    try {
      const res = await api.delete(`/projects/${id}/questions/${itemId}`);
      setProject((prev) => ({ ...prev, clarificationQuestions: res.data.clarificationQuestions }));
      toast.success('Question removed.');
    } catch {
      toast.error('Failed to delete question.');
    }
  };

  // --- Save Inline Edit ---
  const saveInlineEdit = async () => {
    if (!editingItem) return;
    try {
      if (editingItem.type === 'requirement') {
        const res = await api.patch(`/projects/${id}/requirements/${editingItem.id}`, {
          description: editingItem.text,
        });
        setProject((prev) => ({
          ...prev,
          freelancerEditedRequirements: res.data.freelancerEditedRequirements,
        }));
      } else if (editingItem.type === 'deliverable') {
        const res = await api.patch(`/projects/${id}/deliverables/${editingItem.id}`, {
          description: editingItem.text,
        });
        setProject((prev) => ({ ...prev, deliverables: res.data.deliverables }));
      } else if (editingItem.type === 'question') {
        const res = await api.patch(`/projects/${id}/questions/${editingItem.id}`, {
          question: editingItem.text,
          answer: editingItem.answer,
        });
        setProject((prev) => ({
          ...prev,
          clarificationQuestions: res.data.clarificationQuestions,
        }));
      }
      setEditingItem(null);
      toast.success('Updated.');
    } catch {
      toast.error('Failed to save changes.');
    }
  };

  const saveNotes = async () => {
    try {
      await api.patch(`/projects/${id}`, { projectNotes: notes });
      toast.success('Project notes saved.');
    } catch {
      toast.error('Failed to save notes.');
    }
  };

  if (loading) {
    return (
      <FreelancerLayout projectId={id}>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        </div>
      </FreelancerLayout>
    );
  }

  if (!project) return null;

  const requirements = project.freelancerEditedRequirements || [];
  const deliverables = project.deliverables || [];
  const questions = project.clarificationQuestions || [];

  return (
    <FreelancerLayout projectId={id}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">
                Requirement Review Checklist
              </h1>
              <StatusBadge status={project.projectStatus} />
            </div>
            <p className="text-sm text-slate-600 mt-1">{project.projectName}</p>
          </div>
          <Link
            to={`/freelancer/projects/${id}/generate`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 shadow-xs whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Proceed to Create UI
          </Link>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-indigo-900">
          <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>
            <strong>AI Classification vs. Completion:</strong> Items classified as{' '}
            <em>Confirmed</em>, <em>Unclear</em>, or <em>Missing</em> start as{' '}
            <strong>Pending</strong>. Check items off as you verify and complete them.
          </span>
        </div>

        {/* Sections 1-3: Confirmed, Unclear, Missing Requirements */}
        {REQUIREMENT_SECTIONS.map((section) => {
          const items = requirements.filter((r) => r.category === section.key);
          return (
            <section
              key={section.key}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{section.subtitle}</p>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full border ${section.badgeClass}`}
                >
                  {items.filter((i) => i.completed).length}/{items.length} Completed
                </span>
              </div>

              <div className="space-y-2">
                {items.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No items in this section yet.</p>
                ) : (
                  items.map((item) => {
                    const isEditing =
                      editingItem?.type === 'requirement' && editingItem.id === item._id;

                    return (
                      <div
                        key={item._id}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
                      >
                        <button
                          onClick={() => handleToggleRequirement(item)}
                          className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                          title={item.completed ? 'Mark as pending' : 'Mark as completed'}
                        >
                          {item.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={editingItem.text}
                                onChange={(e) =>
                                  setEditingItem((prev) => ({ ...prev, text: e.target.value }))
                                }
                                className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm bg-white"
                              />
                              <button
                                onClick={saveInlineEdit}
                                className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingItem(null)}
                                className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <p
                              className={`text-sm ${
                                item.completed ? 'line-through text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              {item.description}
                            </p>
                          )}
                        </div>

                        {!isEditing && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                setEditingItem({
                                  type: 'requirement',
                                  id: item._id,
                                  text: item.description,
                                })
                              }
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRequirement(item._id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newReqText[section.key]}
                  onChange={(e) =>
                    setNewReqText((prev) => ({ ...prev, [section.key]: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === 'Enter' && handleAddRequirement(section.key)}
                  placeholder="Add requirement..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  onClick={() => handleAddRequirement(section.key)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            </section>
          );
        })}

        {/* Section 4: Deliverables */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">4. Deliverables</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Expected project outputs included in UI generation.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {deliverables.filter((d) => d.completed).length}/{deliverables.length} Completed
            </span>
          </div>

          <div className="space-y-2">
            {deliverables.map((item) => {
              const isEditing =
                editingItem?.type === 'deliverable' && editingItem.id === item._id;
              return (
                <div
                  key={item._id}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
                >
                  <button
                    onClick={() => handleToggleDeliverable(item)}
                    className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editingItem.text}
                          onChange={(e) =>
                            setEditingItem((prev) => ({ ...prev, text: e.target.value }))
                          }
                          className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm bg-white"
                        />
                        <button
                          onClick={saveInlineEdit}
                          className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingItem(null)}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p
                        className={`text-sm ${
                          item.completed ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {item.description}
                      </p>
                    )}
                  </div>
                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() =>
                          setEditingItem({
                            type: 'deliverable',
                            id: item._id,
                            text: item.description,
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteDeliverable(item._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddDeliverable()}
              placeholder="Add deliverable..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            <button
              onClick={handleAddDeliverable}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </section>

        {/* Section 5: Clarification Questions & Answers */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                5. Clarification Questions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Record client answers here so the UI generator uses accurate details.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {questions.filter((q) => q.completed).length}/{questions.length} Resolved
            </span>
          </div>

          <div className="space-y-3">
            {questions.map((item) => {
              const isEditing =
                editingItem?.type === 'question' && editingItem.id === item._id;

              return (
                <div
                  key={item._id}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-2"
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleToggleQuestion(item)}
                      className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editingItem.text}
                            onChange={(e) =>
                              setEditingItem((prev) => ({ ...prev, text: e.target.value }))
                            }
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                          />
                          <textarea
                            rows={2}
                            value={editingItem.answer}
                            onChange={(e) =>
                              setEditingItem((prev) => ({ ...prev, answer: e.target.value }))
                            }
                            placeholder="Client's answer or clarification..."
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={saveInlineEdit}
                              className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingItem(null)}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-slate-800">{item.question}</p>
                          <p className="text-xs text-slate-600 mt-1">
                            {item.answer ? (
                              <span>
                                <strong>Answer:</strong> {item.answer}
                              </span>
                            ) : (
                              <span className="italic text-slate-400">
                                No answer recorded yet — click edit to add client response.
                              </span>
                            )}
                          </p>
                        </>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() =>
                            setEditingItem({
                              type: 'question',
                              id: item._id,
                              text: item.question,
                              answer: item.answer || '',
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                          title="Edit / Add Answer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(item._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddQuestion()}
              placeholder="Add clarification question..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            <button
              onClick={handleAddQuestion}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </section>

        {/* Project Notes */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Project Notes</h2>
            <button
              onClick={saveNotes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
            >
              <Save className="w-3.5 h-3.5" />
              Save Notes
            </button>
          </div>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Design direction, component preferences, or implementation notes..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </section>
      </div>
    </FreelancerLayout>
  );
}
