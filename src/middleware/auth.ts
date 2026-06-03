import { Request, Response, NextFunction } from 'express';
import { Role, User } from '../types';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        // For this exercise, manually attach a user with the CONTRIBUTOR role if a token exists
        const token = authHeader.split(' ')[1];

        // Simulate finding a user from token
        // In a real app, you'd verify JWT here
        if (token) {
            req.user = {
                id: 'user-123',
                role: Role.CONTRIBUTOR,
            };

            // Special tokens for testing roles during interview
            if (token === 'admin-token') {
                req.user.role = Role.ADMIN;
            } else if (token === 'editor-token') {
                req.user.role = Role.EDITOR;
            }
        }
        return next();
    }

    res.status(401).json({ message: 'Unauthorized: No token provided' });
};

export const authorize = (allowedRoles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
        }

        next();
    };
};
