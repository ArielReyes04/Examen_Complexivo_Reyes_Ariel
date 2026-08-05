package ec.edu.espe.master.security.service;


import ec.edu.espe.master.entity.User;
import ec.edu.espe.master.repository.UsersRepository;
import ec.edu.espe.master.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {
    private final UsersRepository usersRepository;
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = usersRepository.findByUsername(username)
                .orElseThrow(()->new UsernameNotFoundException("El usuario: :"+username+"no existe"));
        return new UserDetailsImpl(user);
    }
}
