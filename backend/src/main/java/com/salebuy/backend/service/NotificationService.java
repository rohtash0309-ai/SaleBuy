
package com.salebuy.backend.service;

import com.salebuy.backend.entity.Notification;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(
            NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    // Create notification
    public Notification createNotification(
            User user, String message, String type) {

        Notification notification = new Notification();

        notification.setUser(user);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        return notificationRepository.save(notification);
    }

    // Get all notifications
    public List<Notification> getUserNotifications(User user) {
        return notificationRepository
                .findByUserOrderByCreatedAtDesc(user);
    }

    // Get unread notification count
    public long getUnreadCount(User user) {
        return notificationRepository
                .countByUserAndIsReadFalse(user);
    }

    // Mark notification as read
    public Optional<Notification> markAsRead(Long notificationId) {

        Optional<Notification> optional =
                notificationRepository.findById(notificationId);

        if (optional.isEmpty()) {
            return Optional.empty();
        }

        Notification notification = optional.get();

        notification.setRead(true);

        return Optional.of(
                notificationRepository.save(notification)
        );
    }
}
