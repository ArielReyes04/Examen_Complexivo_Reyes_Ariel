package ec.edu.espe.master.services;


import ec.edu.espe.master.dto.request.ChangePasswordRequest;
import ec.edu.espe.master.dto.request.RegisterRequest;
import ec.edu.espe.master.dto.request.UserRequest;
import ec.edu.espe.master.dto.response.UserResponse;

import java.util.List;
import java.util.UUID;

public interface UserService {
    List<UserResponse> getAllUsers();
    UserResponse getUserById(UUID userId);
    UserResponse createUser(UserRequest userRequest);
    UserResponse register(RegisterRequest registerRequest);
    UserResponse updateUser(UUID userId, UserRequest userRequest);
    void deactivateUser(UUID userId);
    UserResponse assignRole(UUID userId, UUID roleId);
    UserResponse removeRole(UUID userId, UUID roleId);
    void changePassword(UUID userId, ChangePasswordRequest request);
    UserResponse updateCurrentUserProfile(UUID userId, UserRequest request);
}

