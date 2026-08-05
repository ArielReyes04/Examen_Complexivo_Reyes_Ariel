package ec.edu.espe.master.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LoginRequest {

    @NotBlank(message = "El usenamees obligatoro")
    @Size(max = 15, message = "El usuario no puede tener mas de15 caracteres")
    private String username;

    @NotBlank
    private String password;

    //agregarvalidaciones
}
