import React, { useState, useEffect } from 'react';
import api from '../src/api/client';
import type { Video } from '../types';
import { PlusIcon, EditIcon, TrashIcon } from './icons';
import VideoEditModal from './VideoEditModal';

interface Course {
  id: number;
  title: string;
  description?: string;
  thumbnail_url?: string;
}

interface Lesson {
  id: number;
  course_id: number;
  title: string;
  description?: string;
  youtube_video_id: string;
  order_index: number;
}

const AdminView: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchLessons(selectedCourse.id);
    } else {
      setLessons([]);
    }
  }, [selectedCourse]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get<Course[]>('/courses');
      setCourses(response.data);
      if (response.data.length > 0 && !selectedCourse) {
        setSelectedCourse(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLessons = async (courseId: number) => {
    try {
      const response = await api.get<Lesson[]>(`/courses/${courseId}/lessons`);
      setLessons(response.data);
    } catch (error) {
      console.error('Error fetching lessons:', error);
    }
  };

  const handleAddCourse = async () => {
    const title = prompt('Digite o nome do novo curso:');
    if (title && title.trim()) {
      try {
        const response = await api.post<Course>('/courses', {
          title: title.trim(),
          description: '',
          thumbnail_url: `https://via.placeholder.com/400x225/667eea/ffffff?text=${encodeURIComponent(title.trim())}`
        });
        await fetchCourses();
        setSelectedCourse(response.data);
      } catch (error) {
        console.error('Error creating course:', error);
        alert('Erro ao criar curso');
      }
    }
  };

  const handleEditCourse = async (course: Course) => {
    const newTitle = prompt('Digite o novo nome para o curso:', course.title);
    if (newTitle && newTitle.trim() && newTitle.trim() !== course.title) {
      try {
        await api.put(`/courses/${course.id}`, {
          title: newTitle.trim(),
          description: course.description,
          thumbnail_url: course.thumbnail_url
        });
        await fetchCourses();
        if (selectedCourse?.id === course.id) {
          setSelectedCourse({ ...course, title: newTitle.trim() });
        }
      } catch (error) {
        console.error('Error updating course:', error);
        alert('Erro ao atualizar curso');
      }
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (window.confirm(`Tem certeza que deseja excluir o curso "${course.title}" e todas as suas aulas?`)) {
      try {
        await api.delete(`/courses/${course.id}`);
        if (selectedCourse?.id === course.id) {
          setSelectedCourse(null);
        }
        await fetchCourses();
      } catch (error) {
        console.error('Error deleting course:', error);
        alert('Erro ao excluir curso');
      }
    }
  };

  const handleAddLesson = () => {
    setEditingLesson(null);
    setIsVideoModalOpen(true);
  };

  const handleEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setIsVideoModalOpen(true);
  };

  const handleDeleteLesson = async (lessonId: number) => {
    if (window.confirm('Tem certeza que deseja excluir esta aula?')) {
      try {
        await api.delete(`/lessons/${lessonId}`);
        if (selectedCourse) {
          await fetchLessons(selectedCourse.id);
        }
      } catch (error) {
        console.error('Error deleting lesson:', error);
        alert('Erro ao excluir aula');
      }
    }
  };

  const handleSaveLesson = async (videoData: Omit<Video, 'id'>) => {
    if (!selectedCourse) return;

    try {
      const youtubeVideoId = videoData.videoUrl.includes('youtube.com') 
        ? new URL(videoData.videoUrl).searchParams.get('v') || videoData.videoUrl
        : videoData.videoUrl;

      if (editingLesson) {
        // Update
        await api.put(`/lessons/${editingLesson.id}`, {
          title: videoData.title,
          description: videoData.description,
          youtube_video_id: youtubeVideoId,
          order_index: editingLesson.order_index
        });
      } else {
        // Create
        await api.post('/lessons', {
          course_id: selectedCourse.id,
          title: videoData.title,
          description: videoData.description,
          youtube_video_id: youtubeVideoId,
          order_index: lessons.length
        });
      }
      await fetchLessons(selectedCourse.id);
      setIsVideoModalOpen(false);
    } catch (error) {
      console.error('Error saving lesson:', error);
      alert('Erro ao salvar aula');
    }
  };

  const getLessonVideo = (lesson: Lesson): Video => ({
    id: lesson.id,
    title: lesson.title,
    description: lesson.description || '',
    duration: 'N/A',
    thumbnail: `https://img.youtube.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`,
    videoUrl: `https://www.youtube.com/watch?v=${lesson.youtube_video_id}`
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-400">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in p-8">
      <h2 className="text-3xl font-bold tracking-tight text-white mb-8">Painel de Administração</h2>

      <div className="flex gap-8" style={{ height: 'calc(100vh - 12rem)' }}>
        {/* Course List */}
        <div className="w-1/3 shrink-0 bg-black border border-zinc-800 rounded-xl flex flex-col">
          <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
            <h3 className="text-lg font-bold">Cursos</h3>
            <button onClick={handleAddCourse} className="flex items-center text-sm font-medium text-white bg-zinc-800 px-3 py-1.5 rounded-lg hover:bg-zinc-700 transition-colors">
              <PlusIcon className="w-4 h-4 mr-2" />
              Adicionar
            </button>
          </div>
          <ul className="flex-grow overflow-y-auto p-2">
            {courses.length === 0 ? (
              <p className="text-center text-gray-500 p-4">Nenhum curso criado.</p>
            ) : courses.map(course => (
              <li key={course.id}>
                <button 
                  onClick={() => setSelectedCourse(course)}
                  className={`w-full text-left p-3 rounded-lg group transition-colors flex justify-between items-center ${selectedCourse?.id === course.id ? 'bg-zinc-800' : 'hover:bg-zinc-900'}`}
                >
                  <span className="font-medium">{course.title}</span>
                  <span className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); handleEditCourse(course); }} className="p-1 hover:text-white text-gray-400"><EditIcon className="w-4 h-4" /></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteCourse(course); }} className="p-1 hover:text-red-500 text-gray-400"><TrashIcon className="w-4 h-4" /></button>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Lesson List */}
        <div className="flex-grow bg-black border border-zinc-800 rounded-xl flex flex-col">
          {selectedCourse ? (
            <>
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                <h3 className="text-lg font-bold truncate pr-4">Aulas em "{selectedCourse.title}"</h3>
                <button onClick={handleAddLesson} className="flex items-center text-sm font-medium text-white bg-zinc-800 px-3 py-1.5 rounded-lg hover:bg-zinc-700 transition-colors shrink-0">
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Nova Aula
                </button>
              </div>
              <ul className="flex-grow overflow-y-auto p-2 space-y-2">
                {lessons.length === 0 ? (
                  <p className="text-center text-gray-500 p-4">Nenhuma aula neste curso.</p>
                ) : lessons.map(lesson => {
                  const video = getLessonVideo(lesson);
                  return (
                    <li key={lesson.id} className="p-2 rounded-lg bg-zinc-900 group flex items-center gap-4">
                      <img src={video.thumbnail} alt={video.title} className="w-24 aspect-video object-cover rounded-md shrink-0" />
                      <div className="flex-grow overflow-hidden">
                        <p className="font-semibold text-sm truncate">{video.title}</p>
                        <p className="text-xs text-gray-400 truncate">{video.description}</p>
                      </div>
                      <div className="flex items-center pr-2">
                        <button onClick={() => handleEditLesson(lesson)} className="p-2 hover:bg-zinc-800 text-gray-400 hover:text-white rounded-md transition-colors"><EditIcon className="w-5 h-5"/></button>
                        <button onClick={() => handleDeleteLesson(lesson.id)} className="p-2 hover:bg-zinc-800 text-gray-400 hover:text-red-500 rounded-md transition-colors"><TrashIcon className="w-5 h-5"/></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <p>Selecione ou crie um curso para ver as aulas.</p>
            </div>
          )}
        </div>
      </div>
      
      {isVideoModalOpen && (
        <VideoEditModal 
          onClose={() => setIsVideoModalOpen(false)} 
          onSave={handleSaveLesson}
          video={editingLesson ? getLessonVideo(editingLesson) : null} 
        />
      )}
    </div>
  );
};

export default AdminView;
