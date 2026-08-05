package ec.edu.espe.master.services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendCredentialsEmail(String to, String username, String password) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject("Bienvenido - Tus credenciales de acceso");
            message.setText("Hola,\n\n" +
                    "Tu cuenta ha sido creada exitosamente. A continuación, tus credenciales de acceso:\n\n" +
                    "Usuario: " + username + "\n" +
                    "Contraseña: " + password + "\n\n" +
                    "Te recomendamos cambiar tu contraseña una vez ingreses al sistema.\n\n" +
                    "Saludos,\n" +
                    "El equipo de administración.");

            System.out.println(">>> ENVIANDO CORREO A: " + to + " CON USUARIO: " + username);
            mailSender.send(message);
            log.info("Email de credenciales enviado a {}", to);
        } catch (Exception e) {
            log.error("Error al enviar el email de credenciales a {}: {}", to, e.getMessage());
            e.printStackTrace();
            // No lanzamos la excepción para evitar bloquear la creación del usuario si falla el email
        }
    }
}
