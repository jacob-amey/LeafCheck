"""Deterministic prediction policies shared by validation, testing and the app."""

import math

import torch


class PredictionScores(torch.nn.Module):
    """Convert one or more CNNs' raw outputs to the selected classification scores.

    The output can be used by cross-entropy and softmax. For D4 policies it
    contains log probabilities scored across eight views (and averaged on the
    probability scale across ensemble members when configured), optionally
    shifted by a class-prior logit adjustment (-prior_tau * log(p_c)).
    """

    def __init__(self, network, policy=None):
        super().__init__()
        if isinstance(network, (list, tuple)):
            if not network:
                raise ValueError("PredictionScores requires at least one network")
            self.networks = torch.nn.ModuleList(network)
            self.network = self.networks[0]
        else:
            self.network = network
            self.networks = torch.nn.ModuleList([network])
        self.policy = policy or {"name": "single_view"}
        name = self.policy["name"]
        self.temperature = float(self.policy.get("temperature", 1.0))
        self.batch_views = self.policy.get("batch_views", False)
        if not math.isfinite(self.temperature) or self.temperature <= 0:
            raise ValueError("Prediction temperature must be positive and finite")
        self.views = ()
        if name in {"d4_probability_mean", "d4_ensemble_probability_mean"}:
            self.views = tuple(range(8))
        elif name == "d4_subset_probability_mean":
            self.views = tuple(self.policy["views"])
            if (not self.views or any(type(index) is not int or index not in range(8) for index in self.views)
                    or len(set(self.views)) != len(self.views)):
                raise ValueError("Inference views must be distinct indices from 0 through 7")
        bias = None
        prior_tau = float(self.policy.get("prior_tau", 0.0))
        if not math.isfinite(prior_tau):
            raise ValueError("prior_tau must be finite")
        if name == "train_prior_quarter":
            counts = self.policy["training_counts"]
            if len(counts) != 177 or any(type(n) is not int or n < 1 for n in counts) or sum(counts) != 59008:
                raise ValueError("The prior policy requires the frozen training counts in class order")
            bias = -.25 * (torch.tensor(counts, dtype=torch.float32) / sum(counts)).log()
        elif name not in {"single_view", "d4_probability_mean", "d4_subset_probability_mean", "d4_ensemble_probability_mean"}:
            raise ValueError(f"Unknown inference policy: {name}")
        elif prior_tau != 0.0:
            counts = self.policy.get("training_counts")
            if not counts or any(type(n) is not int or n < 1 for n in counts):
                raise ValueError("prior_tau requires positive integer training_counts in class order")
            total = sum(counts)
            bias = -prior_tau * (torch.tensor(counts, dtype=torch.float32) / total).log()
        if type(self.batch_views) is not bool or (self.batch_views and not self.views):
            raise ValueError("Batching is available only for a multi-view inference policy")
        self.register_buffer("class_bias", bias)

    def _d4_log_probs(self, model, x):
        flipped = x.flip(-1) if any(index >= 4 for index in self.views) else None
        transformed = (
            torch.rot90(flipped if index >= 4 else x, index % 4, (-2, -1))
            for index in self.views
        )
        if self.batch_views and x.device.type == 'cpu' and len(x) == 1 and not model.training:
            batch = torch.cat(tuple(transformed)).contiguous(memory_format=torch.channels_last)
            views = iter(model(batch).log_softmax(1).split(1))
        else:
            views = (model(view.contiguous(memory_format=torch.channels_last)).log_softmax(1)
                     for view in transformed)
        aggregate = next(views)
        for scores in views:
            aggregate = torch.logaddexp(aggregate, scores)
        return aggregate - math.log(len(self.views))

    def forward(self, x):
        if self.views:
            if len(self.networks) == 1:
                scores = self._d4_log_probs(self.network, x)
            else:
                member_scores = [self._d4_log_probs(model, x) for model in self.networks]
                aggregate = member_scores[0]
                for item in member_scores[1:]:
                    aggregate = torch.logaddexp(aggregate, item)
                scores = aggregate - math.log(len(member_scores))
            if self.class_bias is not None:
                scores = scores + self.class_bias
            return scores / self.temperature
        scores = self.network(x)
        if self.class_bias is not None:
            scores = scores + self.class_bias
        return scores / self.temperature
