from copy import deepcopy


class HeadToHeadState:

    @staticmethod
    def get(round_obj):
        state = round_obj.state or {}

        if not isinstance(state, dict):
            raise ValueError(
                "Invalid head-to-head round state."
            )

        return deepcopy(state)

    @staticmethod
    def set(round_obj, state):
        if not isinstance(state, dict):
            raise ValueError(
                "Head-to-head state must be a dictionary."
            )

        round_obj.state = deepcopy(state)

    @staticmethod
    def clear(round_obj):
        round_obj.state = {}
  
    @staticmethod
    def update(round_obj, **values):
        state = HeadToHeadState.get(round_obj)
        state.update(values)
        HeadToHeadState.set(round_obj, state)

    @staticmethod
    def get_value(round_obj, key, default=None):
        state = HeadToHeadState.get(round_obj)
        return state.get(key, default)