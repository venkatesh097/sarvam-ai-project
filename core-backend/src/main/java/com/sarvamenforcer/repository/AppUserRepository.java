package com.sarvamenforcer.repository;

import com.sarvamenforcer.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, String> {
}
