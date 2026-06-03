import express, { Request, Response } from 'express';
import cors from 'cors';
import { authenticate, authorize } from './middleware/auth';
import { Role } from './types';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Mock DB
let content = [
    { id: 1, title: 'First Post', body: 'This is the first post.' },
    { id: 2, title: 'Second Post', body: 'This is the second post.' },
];

let activities: any[] = [
    { id: 1, type: 'CREATE', message: 'Platform initialized', timestamp: new Date().toISOString(), user: 'system' }
];

const logActivity = (type: string, message: string, user?: string) => {
    activities.unshift({
        id: Date.now(),
        type,
        message,
        timestamp: new Date().toISOString(),
        user: user || 'anonymous'
    });
    // Keep only last 50 activities
    if (activities.length > 50) activities.pop();
};

app.get('/activities', authenticate, (req, res) => {
    res.json(activities);
});

// Profile route - Accessible to any authenticated user
app.get('/profile', authenticate, (req: Request, res: Response) => {
    res.json({
        message: 'Profile data retrieved successfully',
        user: req.user,
    });
});

app.put('/profile', authenticate, (req: Request, res: Response) => {
    const { name, email } = req.body;
    // In a real app, you would save this to a database
    // Here we'll just return the updated user object (mocked)
    res.json({
        message: 'Profile updated successfully',
        user: {
            ...req.user,
            name: name || req.user?.id,
            email: email || `${req.user?.id.toLowerCase()}@platform.io`
        },
    });
});

// Content routes - Accessible to ADMIN and EDITOR
app.get('/content', authenticate, (req, res) => {
    res.json(content);
});

app.post('/content', authenticate, authorize([Role.ADMIN, Role.EDITOR]), (req: Request, res: Response) => {
    const { title, body } = req.body;
    const newItem = { id: Date.now(), title, body };
    content.push(newItem);
    logActivity('CREATE', `Created item: ${title}`, req.user?.id);
    res.status(201).json(newItem);
});

app.put('/content/:id', authenticate, authorize([Role.ADMIN, Role.EDITOR]), (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { title, body } = req.body;
    const index = content.findIndex(item => item.id === parseInt(id));

    if (index !== -1) {
        content[index] = { ...content[index], title, body };
        logActivity('UPDATE', `Updated item: ${title}`, req.user?.id);
        res.json(content[index]);
    } else {
        res.status(404).json({ message: 'Content not found' });
    }
});

// System route - Accessible only to ADMIN
app.delete('/system', authenticate, authorize([Role.ADMIN]), (req: Request, res: Response) => {
    res.json({ message: 'System reset initiated by admin' });
});

app.delete('/content/:id', authenticate, authorize([Role.ADMIN]), (req: Request, res: Response) => {
    const id = req.params.id as string;
    const item = content.find(i => i.id === parseInt(id));
    content = content.filter(item => item.id !== parseInt(id));
    logActivity('DELETE', `Deleted item: ${item?.title || id}`, req.user?.id);
    res.json({ message: 'Content deleted successfully' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
