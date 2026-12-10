package com.smarttraffic.road.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.function.Supplier;

@Component
public class QueueTransaction {

    private final TransactionTemplate transaction;

    public QueueTransaction(
            TransactionTemplate transaction) {

        this.transaction = transaction;
    }

    public synchronized <T> T execute(
            Supplier<T> operation) {

        return transaction.execute(
                status -> operation.get()
        );
    }
}