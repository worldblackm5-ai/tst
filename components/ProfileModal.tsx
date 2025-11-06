import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { CloseIcon, UserIcon, LockClosedIcon, EmailIcon, CameraIcon } from './icons';
import type { User } from '../types';

interface ProfileModalProps {
  onClose: () => void;
  user: User;
  onSave: (updatedUser: User) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ onClose, user, onSave }) => {
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    password: '',
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Cleanup the object URL to avoid memory leaks
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
        alert("Por favor, selecione um arquivo de imagem válido.");
        return;
    }

    try {
        setIsUploading(true);
        setSelectedFile(file);
        
        // Mostrar preview imediatamente
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }
        const preview = URL.createObjectURL(file);
        setImagePreview(preview);

        // Fazer upload automaticamente
        const formDataUpload = new FormData();
        formDataUpload.append('profileImage', file);
        
        const uploadResponse = await axios.post('/api/profile/upload-image', formDataUpload, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        
        if (uploadResponse.data.success) {
          // Atualizar o usuário imediatamente
          const updatedUser = {
            ...user,
            avatar: uploadResponse.data.imageUrl,
          };
          onSave(updatedUser);
        }
    } catch (error) {
      console.error('Erro ao fazer upload da imagem:', error);
      alert('Erro ao fazer upload da imagem. Tente novamente.');
      // Reverter preview em caso de erro
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
      setImagePreview(null);
      setSelectedFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSaveChanges = async () => {
    try {
      // A imagem já foi enviada automaticamente, só precisamos atualizar o nome
      await axios.put('/api/profile', {
        name: formData.name,
        bio: '',
        profile_image_url: user.avatar
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const updatedUser = {
        ...user,
        name: formData.name,
        email: formData.email,
      };
      onSave(updatedUser);
      onClose();
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      alert('Erro ao salvar alterações. Tente novamente.');
    }
  };


  return (
    <div 
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-black border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl animate-fade-in-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-6 border-b border-zinc-800">
          <h3 className="text-xl font-semibold">Editar Perfil</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-zinc-900 transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-500">
            <CloseIcon />
          </button>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex justify-center">
            <div className="relative group">
                <img 
                    src={imagePreview || user.avatar} 
                    alt="Foto de perfil" 
                    className="w-28 h-28 rounded-full object-cover border-2 border-zinc-700" 
                />
                {isUploading ? (
                  <div className="absolute inset-0 bg-black/80 rounded-full flex items-center justify-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                      <span className="text-xs text-white">Salvando...</span>
                    </div>
                  </div>
                ) : (
                  <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-zinc-500"
                      aria-label="Alterar foto de perfil"
                  >
                      <CameraIcon className="w-8 h-8 text-white" />
                  </button>
                )}
                <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/png, image/jpeg, image/webp"
                    className="hidden"
                    disabled={isUploading}
                />
            </div>
          </div>

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
              Nome
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <UserIcon className="w-5 h-5 text-gray-500" />
              </span>
              <input 
                type="text" 
                id="name" 
                value={formData.name}
                onChange={handleInputChange}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-zinc-500 transition" 
              />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
              Email
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <EmailIcon className="w-5 h-5 text-gray-500" />
              </span>
              <input 
                type="email" 
                id="email" 
                value={formData.email}
                onChange={handleInputChange}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-zinc-500 transition" 
              />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
              Nova Senha
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <LockClosedIcon className="w-5 h-5 text-gray-500" />
              </span>
              <input 
                type="password" 
                id="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Deixe em branco para não alterar"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-zinc-500 transition" 
              />
            </div>
          </div>
        </div>
        <div className="px-6 py-4 bg-black/50 border-t border-zinc-800 flex justify-end space-x-3 rounded-b-2xl">
          <button 
            onClick={onClose} 
            className="px-4 py-2 text-sm font-medium text-gray-300 bg-transparent border border-zinc-800 rounded-lg hover:bg-zinc-900 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-zinc-500"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSaveChanges} 
            className="px-4 py-2 text-sm font-medium text-white bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-zinc-500"
          >
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;