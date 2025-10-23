"use client";

import { fechUserData } from "@/utils/helper";
import {
    AccessTime,
    CameraAlt,
    CheckCircle,
    Close,
    DoNotDisturb,
    Edit,
    Message,
    OfflineBolt,
    Phone,
    Save
} from "@mui/icons-material";
import {
    Avatar,
    Box,
    Button,
    Chip,
    Dialog,
    DialogContent,
    IconButton,
    Stack,
    TextField,
    Typography
} from "@mui/material";
import axios from "axios";
import React, { useEffect, useRef, useState } from "react";

interface UserProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    name: string;
    avatar?: string;
    username?: string;
    bio?: string;
    phone?: string;
    onMessageClick?: () => void;
    onCallClick?: () => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
    isOpen,
    onClose,
    name,
    avatar,
    username,
    bio = "Hey there! I am using Telegram",
    phone,
    onMessageClick,
    onCallClick,
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [userData, setUserData] = useState<any>(null);
    const [editData, setEditData] = useState({
        name: "",
        username: "",
        bio: "",
        avatar: "",
        phone: "",
        status: "online"
    });

    const statusOptions = [
        { value: "online", label: "Online", icon: <CheckCircle sx={{ fontSize: 16 }} />, color: "#4CAF50" },
        { value: "away", label: "Away", icon: <AccessTime sx={{ fontSize: 16 }} />, color: "#FF9800" },
        { value: "busy", label: "Busy", icon: <DoNotDisturb sx={{ fontSize: 16 }} />, color: "#F44336" },
        { value: "offline", label: "Offline", icon: <OfflineBolt sx={{ fontSize: 16 }} />, color: "#9E9E9E" }
    ];

    useEffect(() => {
        const loadUser = async () => {
            try {
                const token = localStorage.getItem("accessToken");

                if (!token) {
                    window.location.href = "/register";
                    return;
                }

                const data = await fechUserData(token);

                const userFromBackend = {
                    name: data.displayName || "Unknown",
                    username: data.username || generateUsername(data.displayName),
                    bio: data.bio || "Hey there! I am using Telegram",
                    avatar: data.avatarUrl || "",
                    phone: data.phone || "",
                    status: data.isActive ? "online" : "offline",
                };

                setUserData(userFromBackend);
                setEditData(userFromBackend);
                localStorage.setItem("telegram_user", JSON.stringify(userFromBackend));
            } catch (err) {
                console.error("Userni olishda xato:", err);
                window.location.href = "/register";
            }
        };

        loadUser();
    }, []);

    const generateUsername = (n: string) =>
        n.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

    const handleImageSelect = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert("Rasm hajmi 5MB dan kichik bo'lishi kerak");
                return;
            }
            const reader = new FileReader();
            reader.onload = (ev) => {
                const base64 = ev.target?.result as string;
                const updatedData = { ...editData, avatar: base64 };
                setEditData(updatedData);

                if (!isEditing) {
                    setUserData(updatedData);
                    localStorage.setItem("telegram_user", JSON.stringify(updatedData));
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const formatPhoneNumber = (phone: string) => {
        if (!phone) return "Not specified";
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 9) {
            return `+998 ${cleaned.slice(0, 2)} ${cleaned.slice(2, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7)}`;
        }
        return phone;
    };

    const handleSave = async () => {
        try {
            const token = localStorage.getItem("accessToken");
            if (!token) {
                window.location.href = "/register";
                return;
            }

            const formData = new FormData();

            if (editData.phone !== userData.phone) {
                formData.append("phone", editData.phone || "");
            }
            if (editData.name !== userData.name) {
                formData.append("displayName", editData.name || "");
            }
            if (editData.username !== userData.username) {
                formData.append(
                    "username",
                    editData.username.startsWith("@") ? editData.username : `@${editData.username}`
                );
            }
            if (editData.bio !== userData.bio) {
                formData.append("bio", editData.bio || "");
            }
            if (editData.avatar !== userData.avatar) {
                const avatarFile = dataURLtoFile(editData.avatar, "avatar.png");
                formData.append("avatar", avatarFile);
            }

            if ([...formData.keys()].length === 0) {
                alert("Hech qanday o‘zgarish kiritilmadi!");
                setIsEditing(false);
                return;
            }

            const res = await axios.patch("http://localhost:3000/users/update-me", formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data",
                },
            });

            console.log("Update muvaffaqiyatli:", res.data);
            setUserData(editData);
            localStorage.setItem("telegram_user", JSON.stringify(editData));
            setIsEditing(false);
        } catch (err) {
            console.error("User update xatolik:", err);
            alert("Profilni yangilashda xatolik yuz berdi!");
        }
    };



    function dataURLtoFile(dataurl: string, filename: string) {
        const arr = dataurl.split(",");
        const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new File([u8arr], filename, { type: mime });
    }

    const handleCancel = () => {
        setEditData(userData);
        setIsEditing(false);
    };

    const handleEditStart = () => {
        setEditData(userData);
        setIsEditing(true);
    };

    // Status rangini olish
    const getStatusColor = (status: string) => {
        return statusOptions.find(s => s.value === status)?.color || "#4CAF50";
    };

    // Status ikonkasi
    const getStatusIcon = (status: string) => {
        return statusOptions.find(s => s.value === status)?.icon || <CheckCircle sx={{ fontSize: 16 }} />;
    };

    if (!userData) return null;

    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 2,
                    background: 'linear-gradient(180deg, #1f2c3d 0%, #1a2436 100%)',
                    color: 'white',
                    minHeight: '600px'
                }
            }}
        >
            {/* Header with gradient background */}
            <Box
                sx={{
                    background: 'linear-gradient(135deg, #7266d0 0%, #5a4fbf 100%)',
                    color: 'white',
                    position: 'relative',
                    height: '120px'
                }}
            >
                {/* Close button */}
                <IconButton
                    onClick={onClose}
                    sx={{
                        position: "absolute",
                        right: 8,
                        top: 8,
                        color: "white",
                        backgroundColor: 'rgba(0,0,0,0.2)',
                        '&:hover': {
                            backgroundColor: 'rgba(0,0,0,0.3)',
                        }
                    }}
                >
                    <Close />
                </IconButton>

                {/* Edit/Save button */}
                <IconButton
                    onClick={isEditing ? handleSave : handleEditStart}
                    sx={{
                        position: "absolute",
                        left: 8,
                        top: 8,
                        color: "white",
                        backgroundColor: 'rgba(0,0,0,0.2)',
                        '&:hover': {
                            backgroundColor: 'rgba(0,0,0,0.3)',
                        }
                    }}
                >
                    {isEditing ? <Save /> : <Edit />}
                </IconButton>

                {/* Avatar */}
                <Box sx={{ position: 'absolute', bottom: -40, left: '50%', transform: 'translateX(-50%)' }}>
                    <Box sx={{ position: 'relative' }}>
                        <Avatar
                            src={isEditing ? editData.avatar : userData.avatar}
                            sx={{
                                width: 80,
                                height: 80,
                                border: '4px solid #1f2c3d',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                            }}
                        >
                            {userData.name[0]}
                        </Avatar>

                        {/* Camera button */}
                        <IconButton
                            onClick={handleImageSelect}
                            sx={{
                                position: "absolute",
                                bottom: 0,
                                right: 0,
                                backgroundColor: '#7266d0',
                                color: "white",
                                width: 32,
                                height: 32,
                                '&:hover': {
                                    backgroundColor: '#5a4fbf',
                                },
                                border: '2px solid #1f2c3d'
                            }}
                        >
                            <CameraAlt sx={{ fontSize: 16 }} />
                        </IconButton>

                        <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            hidden
                        />
                    </Box>
                </Box>
            </Box>

            <DialogContent sx={{ mt: 6, pb: 2 }}>
                <Stack spacing={3} alignItems="center" sx={{ width: '100%' }}>

                    {/* User info display */}
                    {!isEditing ? (
                        <>
                            {/* Name and status */}
                            <Stack spacing={1} alignItems="center">
                                <Typography variant="h5" fontWeight="bold">
                                    {userData.name}
                                </Typography>

                                {/* Status chip */}
                                <Chip
                                    icon={getStatusIcon(userData.status)}
                                    label={userData.status?.[0]?.toUpperCase() + userData.status?.slice(1) || "Unknown"}
                                    size="small"
                                    sx={{
                                        backgroundColor: getStatusColor(userData.status),
                                        color: "white",
                                        fontWeight: "500",
                                    }}
                                />


                                <Typography variant="body2" color="grey.400">
                                    {userData.username}
                                </Typography>
                            </Stack>

                            {/* Contact info */}
                            <Stack spacing={2} sx={{ width: '100%', mt: 2 }}>
                                {/* Phone */}
                                {userData.phone && (
                                    <Box sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        p: 2,
                                        backgroundColor: 'rgba(255,255,255,0.05)',
                                        borderRadius: 2
                                    }}>
                                        <Typography variant="body2" color="grey.400">
                                            Phone
                                        </Typography>
                                        <Typography variant="body2" fontWeight="500">
                                            {formatPhoneNumber(userData.phone)}
                                        </Typography>
                                    </Box>
                                )}

                                {/* Bio */}
                                <Box sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    p: 2,
                                    backgroundColor: 'rgba(255,255,255,0.05)',
                                    borderRadius: 2
                                }}>
                                    <Typography variant="body2" color="grey.400">
                                        Bio
                                    </Typography>
                                    <Typography variant="body2" fontWeight="500" textAlign="right" sx={{ maxWidth: '60%' }}>
                                        {userData.bio}
                                    </Typography>
                                </Box>
                            </Stack>

                            {/* Action buttons */}
                            <Stack direction="row" spacing={2} sx={{ width: '100%', mt: 2 }}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<Message />}
                                    onClick={onMessageClick}
                                    sx={{
                                        backgroundColor: '#7266d0',
                                        '&:hover': {
                                            backgroundColor: '#5a4fbf',
                                        },
                                        py: 1.5,
                                        borderRadius: 2
                                    }}
                                >
                                    Message
                                </Button>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<Phone />}
                                    onClick={onCallClick}
                                    sx={{
                                        backgroundColor: '#4CAF50',
                                        '&:hover': {
                                            backgroundColor: '#45a049',
                                        },
                                        py: 1.5,
                                        borderRadius: 2
                                    }}
                                >
                                    Call
                                </Button>
                            </Stack>
                        </>
                    ) : (
                        /* Edit mode */
                        <Stack spacing={3} sx={{ width: '100%' }}>
                            {/* Name */}
                            <TextField
                                label="Name"
                                value={editData.name}
                                onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                                fullWidth
                                variant="outlined"
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        color: 'white',
                                        '& fieldset': {
                                            borderColor: 'rgba(255,255,255,0.3)',
                                        },
                                        '&:hover fieldset': {
                                            borderColor: 'rgba(255,255,255,0.5)',
                                        },
                                        '&.Mui-focused fieldset': {
                                            borderColor: '#7266d0',
                                        },
                                    },
                                    '& .MuiInputLabel-root': {
                                        color: 'grey.400',
                                    }
                                }}
                            />

                            {/* Username */}
                            <TextField
                                label="Username"
                                value={editData.username.replace("@", "")}
                                onChange={(e) => setEditData(prev => ({ ...prev, username: e.target.value }))}
                                fullWidth
                                variant="outlined"
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        color: 'white',
                                        '& fieldset': {
                                            borderColor: 'rgba(255,255,255,0.3)',
                                        },
                                        '&:hover fieldset': {
                                            borderColor: 'rgba(255,255,255,0.5)',
                                        },
                                        '&.Mui-focused fieldset': {
                                            borderColor: '#7266d0',
                                        },
                                    },
                                    '& .MuiInputLabel-root': {
                                        color: 'grey.400',
                                    }
                                }}
                            />

                            {/* Phone */}
                            <TextField
                                label="Phone Number"
                                value={editData.phone}
                                onChange={(e) => setEditData(prev => ({ ...prev, phone: e.target.value }))}
                                fullWidth
                                variant="outlined"
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        color: 'white',
                                        '& fieldset': {
                                            borderColor: 'rgba(255,255,255,0.3)',
                                        },
                                        '&:hover fieldset': {
                                            borderColor: 'rgba(255,255,255,0.5)',
                                        },
                                        '&.Mui-focused fieldset': {
                                            borderColor: '#7266d0',
                                        },
                                    },
                                    '& .MuiInputLabel-root': {
                                        color: 'grey.400',
                                    }
                                }}
                            />

                            {/* Status selection */}
                            <Box>
                                <Typography variant="body2" color="grey.400" sx={{ mb: 1 }}>
                                    Status
                                </Typography>
                                <Stack direction="row" spacing={1} flexWrap="wrap">
                                    {statusOptions.map((status) => (
                                        <Chip
                                            key={status.value}
                                            icon={status.icon}
                                            label={status.label}
                                            onClick={() => setEditData(prev => ({ ...prev, status: status.value }))}
                                            variant={editData.status === status.value ? "filled" : "outlined"}
                                            sx={{
                                                backgroundColor: editData.status === status.value ? status.color : 'transparent',
                                                color: editData.status === status.value ? 'white' : status.color,
                                                borderColor: status.color,
                                                mb: 1
                                            }}
                                        />
                                    ))}
                                </Stack>
                            </Box>

                            {/* Bio */}
                            <TextField
                                label="Bio"
                                value={editData.bio}
                                onChange={(e) => setEditData(prev => ({ ...prev, bio: e.target.value }))}
                                fullWidth
                                multiline
                                rows={3}
                                variant="outlined"
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        color: 'white',
                                        '& fieldset': {
                                            borderColor: 'rgba(255,255,255,0.3)',
                                        },
                                        '&:hover fieldset': {
                                            borderColor: 'rgba(255,255,255,0.5)',
                                        },
                                        '&.Mui-focused fieldset': {
                                            borderColor: '#7266d0',
                                        },
                                    },
                                    '& .MuiInputLabel-root': {
                                        color: 'grey.400',
                                    }
                                }}
                            />

                            {/* Action buttons */}
                            <Stack direction="row" spacing={2}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    onClick={handleCancel}
                                    sx={{
                                        color: 'grey.400',
                                        borderColor: 'rgba(255,255,255,0.3)',
                                        py: 1.5,
                                        borderRadius: 2
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<Save />}
                                    onClick={handleSave}
                                    sx={{
                                        backgroundColor: '#7266d0',
                                        '&:hover': {
                                            backgroundColor: '#5a4fbf',
                                        },
                                        py: 1.5,
                                        borderRadius: 2
                                    }}
                                >
                                    Save Changes
                                </Button>
                            </Stack>
                        </Stack>
                    )}

                    {/* Footer info */}
                    <Typography variant="caption" color="grey.600" sx={{ mt: 2 }}>
                        Telegram • Last seen recently
                    </Typography>
                </Stack>
            </DialogContent>
        </Dialog>
    );
};

export default UserProfileModal;