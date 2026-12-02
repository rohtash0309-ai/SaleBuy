
package com.salebuy.backend;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.util.Scanner;

public class PasswordGenerator {
//Enter new admin password: Rohtash0309 //
    public static void main(String[] args) {

        Scanner scanner = new Scanner(System.in);

        System.out.print("Enter new admin password: ");
        String password = scanner.nextLine();

        BCryptPasswordEncoder encoder =
                new BCryptPasswordEncoder();

        String hashedPassword = encoder.encode(password);

        System.out.println("BCrypt Password:");
        System.out.println(hashedPassword);

        scanner.close();
    }
}
