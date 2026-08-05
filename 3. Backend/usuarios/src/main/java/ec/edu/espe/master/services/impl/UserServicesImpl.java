package ec.edu.espe.master.services.impl;

import ec.edu.espe.master.dto.request.ChangePasswordRequest;
import ec.edu.espe.master.dto.request.RegisterRequest;
import ec.edu.espe.master.dto.request.UserRequest;
import ec.edu.espe.master.dto.response.PersonResponse;
import ec.edu.espe.master.dto.response.UserResponse;
import ec.edu.espe.master.entity.Person;
import ec.edu.espe.master.entity.Role;
import ec.edu.espe.master.entity.User;
import ec.edu.espe.master.entity.UserRole;
import ec.edu.espe.master.entity.UserRoleId;
import ec.edu.espe.master.repository.PersonRepository;
import ec.edu.espe.master.repository.RoleRepository;
import ec.edu.espe.master.repository.UserRoleRepository;
import ec.edu.espe.master.repository.UsersRepository;
import ec.edu.espe.master.services.EmailService;
import ec.edu.espe.master.services.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class UserServicesImpl implements UserService {

    private final UsersRepository usersRepository;
    private final PersonRepository personRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Override
    public List<UserResponse> getAllUsers() {
        return usersRepository.findAll().stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
    }

    @Override
    public UserResponse getUserById(UUID userId) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return mapToUserResponse(user);
    }

    @Override
    public UserResponse createUser(UserRequest userRequest) {
        if (personRepository.existsByDni(userRequest.getDni()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dni already exists");

        if (personRepository.existsByEmail(userRequest.getEmail()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");

        Person objPerson = Person.builder()
                .dni(userRequest.getDni())
                .firstName(userRequest.getFirstName())
                .middleName(userRequest.getMiddleName())
                .lastName(userRequest.getLastName())
                .email(userRequest.getEmail())
                .phoneNumber(userRequest.getPhoneNumber())
                .nationality(userRequest.getNationality())
                .address(userRequest.getAddress())
                .build();

        objPerson = personRepository.save(objPerson);

        String username = generateUsername(objPerson);
        // Use BCrypt via PasswordEncoder instead of MD5
        String hashedPassword = passwordEncoder.encode(objPerson.getDni());

        User objUser = User.builder()
                .person(objPerson)
                .username(username)
                .passwordHash(hashedPassword)
                .build();

        objUser = usersRepository.save(objUser);

        // Assign default CLIENTE role
        Role clienteRole = roleRepository.findByNameIgnoreCase("CLIENTE").orElse(null);
        if (clienteRole != null) {
            UserRoleId userRoleId = new UserRoleId(objUser.getId(), clienteRole.getId());
            UserRole newUserRole = UserRole.builder()
                    .id(userRoleId)
                    .user(objUser)
                    .role(clienteRole)
                    .active(true)
                    .build();
            objUser.getUserRoles().add(newUserRole);
            usersRepository.save(objUser);
        }

        emailService.sendCredentialsEmail(objPerson.getEmail(), username, userRequest.getDni());

        return mapToUserResponse(objUser);
    }

    @Override
    public UserResponse register(RegisterRequest registerRequest) {
        if (personRepository.existsByDni(registerRequest.getDni()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dni already exists");

        if (personRepository.existsByEmail(registerRequest.getEmail()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");

        Person objPerson = Person.builder()
                .dni(registerRequest.getDni())
                .firstName(registerRequest.getFirstName())
                .middleName(registerRequest.getMiddleName())
                .lastName(registerRequest.getLastName())
                .email(registerRequest.getEmail())
                .phoneNumber(registerRequest.getPhoneNumber())
                .nationality(registerRequest.getNationality())
                .address(registerRequest.getAddress())
                .active(true)
                .build();

        objPerson = personRepository.save(objPerson);

        String username = generateUsername(objPerson);
        String hashedPassword = passwordEncoder.encode(registerRequest.getPassword());

        User objUser = User.builder()
                .person(objPerson)
                .username(username)
                .passwordHash(hashedPassword)
                .active(true)
                .tokenVersion(0L)
                .build();

        objUser = usersRepository.save(objUser);

        // Assign default CLIENTE role
        Role clienteRole = roleRepository.findByNameIgnoreCase("CLIENTE")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Role CLIENTE not found"));

        UserRoleId userRoleId = new UserRoleId(objUser.getId(), clienteRole.getId());
        UserRole newUserRole = UserRole.builder()
                .id(userRoleId)
                .user(objUser)
                .role(clienteRole)
                .active(true)
                .build();
        objUser.getUserRoles().add(newUserRole);
        usersRepository.save(objUser);

        emailService.sendCredentialsEmail(objPerson.getEmail(), username, registerRequest.getPassword());

        return mapToUserResponse(objUser);
    }

    @Override
    public UserResponse updateUser(UUID userId, UserRequest userRequest) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Person person = user.getPerson();

        if (personRepository.existsByEmail(userRequest.getEmail()) &&
                !person.getEmail().equals(userRequest.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        }

        if (personRepository.existsByDni(userRequest.getDni()) &&
                !person.getDni().equals(userRequest.getDni())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dni already exists");
        }

        person.setDni(userRequest.getDni());
        person.setFirstName(userRequest.getFirstName());
        person.setMiddleName(userRequest.getMiddleName());
        person.setLastName(userRequest.getLastName());
        person.setEmail(userRequest.getEmail());
        person.setPhoneNumber(userRequest.getPhoneNumber());
        person.setAddress(userRequest.getAddress());
        person.setNationality(userRequest.getNationality());

        personRepository.save(person);
        usersRepository.save(user);

        return mapToUserResponse(user);
    }

    @Override
    public void deactivateUser(UUID userId) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.getPerson().setActive(false);
        personRepository.save(user.getPerson());
    }

    @Override
    public UserResponse assignRole(UUID userId, UUID roleId) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));

        if (!role.getActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role is deactivated");
        }

        // Buscar si ya existe la asignación (activa o inactiva)
        UserRole existing = userRoleRepository.findByUserIdAndRoleId(userId, roleId).orElse(null);
        if (existing != null) {
            if (existing.getActive()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Role already assigned to user");
            }
            // Reactivar
            existing.setActive(true);
            // Si por alguna razón no está en la colección, lo agregamos
            user.getUserRoles().add(existing);
            // No hace falta save explícito porque la entidad está gestionada
        } else {
            // Crear nuevo UserRole y agregarlo a la colección
            UserRole newUserRole = UserRole.builder()
                    .id(new UserRoleId(userId, roleId))
                    .user(user)
                    .role(role)
                    .active(true)
                    .build();
            // Solo lo agregamos a la colección; el cascade se encarga de persistirlo
            user.getUserRoles().add(newUserRole);
            // No llamamos a userRoleRepository.save(newUserRole) para evitar conflicto
        }

        return mapToUserResponse(user);
    }

    @Override
    public UserResponse removeRole(UUID userId, UUID roleId) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));

        UserRole userRole = userRoleRepository.findByUserIdAndRoleIdAndActiveTrue(userId, roleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not assigned to user"));

        userRole.setActive(false);
        userRoleRepository.save(userRole);

        return mapToUserResponse(user);
    }

    @Override
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = usersRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        usersRepository.save(user);
    }

    @Override
    public UserResponse updateCurrentUserProfile(UUID userId, UserRequest request) {
        return updateUser(userId, request);
    }

    // ─── Métodos privados ─────────────────────────────────────

    private String generateUsername(Person person) {
        String firstInitial = "";
        String middleInitial = "";
        String paternalSurname = "";
        String maternalInitial = "";

        if (person.getFirstName() != null && !person.getFirstName().isEmpty()) {
            firstInitial = person.getFirstName().substring(0, 1).toLowerCase();
        }
        if (person.getMiddleName() != null && !person.getMiddleName().isEmpty()) {
            middleInitial = person.getMiddleName().substring(0, 1).toLowerCase();
        }

        String fullLastName = person.getLastName();
        if (fullLastName != null && !fullLastName.isEmpty()) {
            String[] parts = fullLastName.trim().split("\\s+");
            if (parts.length > 0) {
                paternalSurname = parts[0].toLowerCase();
            }
            if (parts.length > 1) {
                maternalInitial = parts[1].substring(0, 1).toLowerCase();
            }
        }

        String baseUsername = (firstInitial + middleInitial + paternalSurname + maternalInitial)
                .replaceAll("[^a-z0-9]", "");

        String candidate = baseUsername;
        int suffix = 1;
        while (usersRepository.existsByUsername(candidate)) {
            candidate = baseUsername + suffix;
            suffix++;
        }

        return candidate;
    }

    private UserResponse mapToUserResponse(User user) {
        List<String> roles = user.getUserRoles().stream()
                .filter(UserRole::getActive)
                .map(ur -> ur.getRole().getName())
                .collect(Collectors.toList());

        Person person = user.getPerson();
        PersonResponse personResponse = PersonResponse.builder()
                .id(person.getId())
                .dni(person.getDni())
                .firstName(person.getFirstName())
                .middleName(person.getMiddleName())
                .lastName(person.getLastName())
                .email(person.getEmail())
                .phoneNumber(person.getPhoneNumber())
                .address(person.getAddress())
                .nationality(person.getNationality())
                .active(person.getActive())
                .build();

        return UserResponse.builder()
                .id(user.getId().toString())
                .username(user.getUsername())
                .active(user.getPerson().getActive())
                .lastLogin(user.getLastLogin())
                .createdAt(user.getCreatedAt())
                .person(personResponse)
                .roles(roles)
                .build();
    }
}